import React from 'react';

export interface ConsoleEntry {
	level: 'log' | 'warn' | 'error';
	text: string;
}

export interface RunnerMessage {
	__luminaRunner?: boolean;
	type?: 'output' | 'done';
	level?: ConsoleEntry['level'];
	text?: string;
}

export type RunnerTarget = 'web' | 'python' | 'backend';

export function getCodeText(node: React.ReactNode): string {
	return React.Children.toArray(node)
		.map((child) => {
			if (typeof child === 'string' || typeof child === 'number') {
				return String(child);
			}
			if (React.isValidElement<{ children?: React.ReactNode }>(child)) {
				return getCodeText(child.props.children);
			}
			return '';
		})
		.join('');
}

export function detectRunnerTarget(language: string): RunnerTarget {
	const lang = language.toLowerCase();
	if (
		[
			'js',
			'javascript',
			'ts',
			'typescript',
			'jsx',
			'tsx',
			'html',
			'css',
		].includes(lang)
	) {
		return 'web';
	}
	if (['py', 'python', 'python3'].includes(lang)) {
		return 'python';
	}
	return 'backend';
}

export function escapeScriptJson(value: string): string {
	return JSON.stringify(value)
		.replace(/</g, '\\u003c')
		.replace(/>/g, '\\u003e')
		.replace(/&/g, '\\u0026');
}

export function buildSandboxedWebDoc(
	codeStr: string,
	language: string,
	stdin: string,
): string {
	const lang = language.toLowerCase();
	const escapedSource = escapeScriptJson(codeStr);
	const escapedStdin = escapeScriptJson(stdin);
	const needsBabel = ['jsx', 'tsx', 'ts', 'typescript'].includes(lang);
	const needsReact = ['jsx', 'tsx'].includes(lang);
	const extension =
		lang === 'typescript' ? 'ts' : lang === 'javascript' ? 'js' : lang;
	const fileName = `snippet.${extension.replace(/[^a-z0-9]/g, '') || 'js'}`;

	const bodySnippet =
		lang === 'html'
			? codeStr
			: lang === 'css'
				? `<style>${codeStr}</style><div style="font-family:sans-serif;padding:12px;">CSS preview rendered.</div>`
				: `<div id="root"></div>`;

	const frameworkScripts = needsReact
		? `<script src="https://unpkg.com/react@18.3.1/umd/react.development.js" referrerpolicy="no-referrer"></script>
<script src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js" referrerpolicy="no-referrer"></script>`
		: '';
	const babelScript = needsBabel
		? '<script src="https://unpkg.com/@babel/standalone@7.26.10/babel.min.js" referrerpolicy="no-referrer"></script>'
		: '';
	const transpile = needsBabel
		? `const compiled = window.Babel.transform(rawCode, {
						presets: ${
							lang === 'tsx' || lang === 'ts' || lang === 'typescript'
								? `[['env', { modules: 'commonjs' }], 'typescript'${needsReact ? `, ['react', { runtime: 'classic' }]` : ''}]`
								: `[['env', { modules: 'commonjs' }], ['react', { runtime: 'classic' }]]`
						},
						filename: ${JSON.stringify(fileName)},
					}).code;`
		: 'const compiled = rawCode;';
	const scriptSnippet =
		lang === 'html' || lang === 'css'
			? ''
			: `
<script>
(async () => {
  const post = (type, extra = {}) => window.parent.postMessage({ __luminaRunner: true, type, ...extra }, '*');
  try {
    const rawCode = ${escapedSource};
    ${transpile}
    const localModule = { exports: {} };
    const localRequire = (name) => {
      if (name === 'react') return window.React;
      if (name === 'react-dom') return window.ReactDOM;
      if (name === 'react-dom/client') return { createRoot: window.ReactDOM?.createRoot };
      throw new Error('The browser sandbox does not provide the "' + name + '" package.');
    };
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    await new AsyncFunction('require', 'module', 'exports', 'React', 'ReactDOM', compiled)(
      localRequire, localModule, localModule.exports, window.React, window.ReactDOM
    );
    const exportedComponent = localModule.exports?.default;
    const root = document.getElementById('root');
    if (typeof exportedComponent === 'function' && root && window.ReactDOM?.createRoot) {
      window.ReactDOM.createRoot(root).render(window.React.createElement(exportedComponent));
    }
  } catch (error) {
    console.error(error);
  } finally {
    post('done');
  }
})();
</script>`;
	const scriptSources = [
		"'unsafe-inline'",
		"'unsafe-eval'",
		...(needsBabel || needsReact ? ['https://unpkg.com'] : []),
	].join(' ');

	return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${scriptSources}; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none';" />
<style>
  body {
    margin: 0;
    padding: 12px;
    background: #09090b;
    color: #f4f4f5;
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    font-size: 13px;
  }
</style>
${frameworkScripts}
${babelScript}
</head>
<body>
<script>
(function() {
  const post = (type, extra = {}) => window.parent.postMessage({ __luminaRunner: true, type, ...extra }, '*');
  const inputs = ${escapedStdin}.split(/\\r?\\n/);
  function sendLog(level, args) {
    const text = Array.from(args).map((item) => {
      if (typeof item === 'string') return item;
      if (item instanceof Error) return item.stack || item.message;
      try { return JSON.stringify(item, null, 2); } catch { return String(item); }
    }).join(' ');
    post('output', { level, text });
  }
  console.log = (...a) => sendLog('log', a);
  console.warn = (...a) => sendLog('warn', a);
  console.error = (...a) => sendLog('error', a);
  window.prompt = () => inputs.shift() ?? null;
  window.onerror = (msg, _src, line, col, err) => {
    sendLog('error', [err?.stack || msg + (line ? ' (line ' + line + ':' + col + ')' : '')]);
    return true;
  };
  window.addEventListener('unhandledrejection', (event) => {
    sendLog('error', [event.reason]);
    event.preventDefault();
  });
})();
</script>
${bodySnippet}
${scriptSnippet}
${lang === 'html' || lang === 'css' ? "<script>window.parent.postMessage({ __luminaRunner: true, type: 'done' }, '*');</script>" : ''}
</body>
</html>`;
}

export function buildSandboxedPythonDoc(
	codeStr: string,
	stdin: string,
): string {
	return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; connect-src https://cdn.jsdelivr.net; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; form-action 'none'; base-uri 'none'; object-src 'none';" />
<style>
  body {
    margin: 0;
    padding: 12px;
    background: #09090b;
    color: #f4f4f5;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
  }
  pre {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
</style>
</head>
<body>
<pre id="runner-output">Loading Python runtime…</pre>
<script>
(async () => {
  const output = document.getElementById('runner-output');
  const post = (type, extra = {}) => {
    if (type === 'output' && typeof extra.text === 'string') {
      if (output.textContent === 'Loading Python runtime…' || output.textContent === 'Running Python code…') {
        output.textContent = '';
      }
      output.textContent = (output.textContent + extra.text).slice(-20000);
    }
    window.parent.postMessage({ __luminaRunner: true, type, ...extra }, '*');
  };
  try {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
      script.referrerPolicy = 'no-referrer';
      script.onload = resolve;
      script.onerror = () => reject(new Error('Could not load Pyodide from cdn.jsdelivr.net.'));
      document.head.appendChild(script);
    });
    const pyodide = await loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/' });
    output.textContent = 'Running Python code…';
    const input = new TextEncoder().encode(${escapeScriptJson(stdin)} + '\\n');
    let inputIndex = 0;
    pyodide.setStdin({
      read: (buffer) => {
        const bytesAvailable = input.length - inputIndex;
        if (bytesAvailable === 0) return 0;
        const bytesToRead = Math.min(buffer.length, bytesAvailable);
        buffer.set(input.subarray(inputIndex, inputIndex + bytesToRead));
        inputIndex += bytesToRead;
        return bytesToRead;
      },
    });
    pyodide.setStdout({ batched: (text) => post('output', { level: 'log', text }) });
    pyodide.setStderr({ batched: (text) => post('output', { level: 'error', text }) });
    const result = await pyodide.runPythonAsync(${escapeScriptJson(codeStr)});
    if (result !== undefined && result !== null) {
      post('output', { level: 'log', text: String(result) });
      if (typeof result.destroy === 'function') result.destroy();
    }
  } catch (error) {
    post('output', { level: 'error', text: error && error.stack ? error.stack : String(error) });
  } finally {
    if (output.textContent === 'Loading Python runtime…' || output.textContent === 'Running Python code…') {
      output.textContent = 'Execution finished with no output.';
    }
    post('done');
  }
})();
</script>
</body>
</html>`;
}

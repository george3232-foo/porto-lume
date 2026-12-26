import {build} from 'esbuild';
const js=await build({entryPoints:['test.mjs'],bundle:true,platform:'node',format:'esm',write:false,logLevel:'warning'});
await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'));
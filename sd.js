import { spawn } from 'child_process';

const endpoint = 'https://stableenrich.dev/api/exa/search';

const body = {
  query: 'founders of Merit Systems',
  numResults: 5,
};

const proc = spawn(
  'npx',
  ['agentcash', 'fetch', endpoint, '-m', 'POST', '-b', JSON.stringify(body)],
  { stdio: 'inherit', shell: true }
);

proc.on('close', (code) => {
  console.log('Process exited with code', code);
});

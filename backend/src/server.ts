import { app } from './app';
import { env } from './config/env';

app.listen(env.port, () => {
  console.log(`Servidor rodando em http://localhost:${env.port}`);
  console.log(`API disponivel em http://localhost:${env.port}/api`);
});

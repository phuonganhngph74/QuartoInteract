import 'dotenv/config'

import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';

import { createApplicationWebSocketServer } from './ws-server.js';

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectoryPath = path.dirname(currentFilePath);
const projectRootPath = path.resolve(currentDirectoryPath, '..');

const outputRootPath = path.join(projectRootPath, '_output');
const slideOutputDirectoryPath = path.join(outputRootPath, 'src', 'slides');
const teacherPagePath = path.join(projectRootPath, 'public', 'teacher', 'index.html');
const runtimeOutputDirectoryPath = path.join(projectRootPath, 'dist', 'public', 'runtime');

const teacherPassword = process.env.TEACHER_PASSWORD;
const port = Number(process.env.PORT ?? 3000);

if (!teacherPassword) {
  throw new Error('TEACHER_PASSWORD must be set before starting the server.');
}

const app = express();

app.use('/public', express.static(path.join(projectRootPath, 'public')));
app.use('/slides', express.static(slideOutputDirectoryPath));
app.use('/runtime', express.static(runtimeOutputDirectoryPath));
app.use('/generated', express.static(path.join(projectRootPath, 'generated')));

app.get('/', (_request: Request, response: Response) => {
  response.redirect('/slides/lecture.html');
});

app.get('/lecture', (_request: Request, response: Response) => {
  response.redirect('/slides/lecture.html');
});

app.get('/lecture.html', (_request: Request, response: Response) => {
  response.redirect('/slides/lecture.html');
});

app.get('/teacher', (_request: Request, response: Response) => {
  response.sendFile(teacherPagePath);
});

const httpServer = createServer(app);

createApplicationWebSocketServer(httpServer, {
  teacherPassword,
});

httpServer.listen(port, () => {
  console.log(`QuartoInteract server listening on http://localhost:${port}`);
  console.log(`Lecture deck: http://localhost:${port}/slides/lecture.html`);
  console.log(`Teacher dashboard: http://localhost:${port}/teacher`);
  console.log(`WebSocket endpoint: ws://localhost:${port}/ws`);
});

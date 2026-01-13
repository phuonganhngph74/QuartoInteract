import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectoryPath = path.dirname(currentFilePath);
const projectRootPath = path.resolve(currentDirectoryPath, '..');

const outputRootPath = path.join(projectRootPath, '_output');
const slideOutputDirectoryPath = path.join(outputRootPath, 'src', 'slides');
const teacherPagePath = path.join(projectRootPath, 'public', 'teacher', 'index.html');

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.use('/public', express.static(path.join(projectRootPath, 'public')));
app.use('/slides', express.static(slideOutputDirectoryPath));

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

app.listen(port, () => {
  console.log(`QuartoInteract server listening on http://localhost:${port}`);
  console.log(`Lecture deck: http://localhost:${port}/slides/lecture.html`);
  console.log(`Teacher dashboard: http://localhost:${port}/teacher`);
});

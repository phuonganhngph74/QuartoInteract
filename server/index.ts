import 'dotenv/config'

import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';

import { readLessonCatalog } from './lessons/lesson-catalog.js';
import { resolveProjectRootPath } from './project-root.js';
import { createApplicationWebSocketServer } from './ws-server.js';

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectoryPath = path.dirname(currentFilePath);
const projectRootPath = resolveProjectRootPath(currentDirectoryPath);

const outputRootPath = path.join(projectRootPath, '_output');
const slideOutputDirectoryPath = path.join(outputRootPath, 'src', 'slides');
const homePagePath = path.join(projectRootPath, 'public', 'home', 'index.html');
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
app.use('/_output', express.static(outputRootPath));

app.use(
  '/lessons/:lessonId/lecture_files',
  (request: Request, response: Response, next) => {
    const lessonId = getRouteParam(request.params.lessonId);
    const lectureFilesDirectoryPath = resolveLessonLectureFilesDirectoryPath(
      lessonId,
    );

    if (!lectureFilesDirectoryPath) {
      next();
      return;
    }

    express.static(lectureFilesDirectoryPath)(request, response, next);
  },
);

app.get('/', (_request: Request, response: Response) => {
  response.sendFile(homePagePath);
});

app.get('/api/lessons', (_request: Request, response: Response) => {
  response.json(readLessonCatalog());
});

app.get('/lecture', (_request: Request, response: Response) => {
  response.redirect('/lessons/lesson-01/lecture');
});

app.get('/lecture.html', (_request: Request, response: Response) => {
  response.redirect('/lessons/lesson-01/lecture');
});

app.get('/teacher', (_request: Request, response: Response) => {
  response.redirect('/lessons/lesson-01/teacher');
});

app.get('/lessons/:lessonId/lecture', (request: Request, response: Response) => {
  sendLessonLecture(getRouteParam(request.params.lessonId), response);
});

app.get(
  '/lessons/:lessonId/lecture-slide',
  (request: Request, response: Response) => {
    sendLessonLecture(getRouteParam(request.params.lessonId), response);
  },
);

app.get('/lessons/:lessonId/teacher', (_request: Request, response: Response) => {
  response.sendFile(teacherPagePath);
});

const httpServer = createServer(app);

createApplicationWebSocketServer(httpServer, {
  teacherPassword,
});

httpServer.listen(port, () => {
  console.log(`QuartoInteract server listening on http://localhost:${port}`);
  console.log(`Student lecture: http://localhost:${port}/lessons/lesson-01/lecture`);
  console.log(
    `Teacher lecture slide: http://localhost:${port}/lessons/lesson-01/lecture-slide`,
  );
  console.log(`Teacher dashboard: http://localhost:${port}/lessons/lesson-01/teacher`);
  console.log(`WebSocket endpoint: ws://localhost:${port}/ws`);
});

function sendLessonLecture(lessonId: string | undefined, response: Response): void {
  const safeLessonId = lessonId ?? "";
  const candidateLectureOutputPaths = [
    path.join(projectRootPath, '_output', 'src', 'lessons', safeLessonId, 'lecture.html'),
    path.join(projectRootPath, '_output', 'lessons', safeLessonId, 'lecture.html'),
  ];

  const lectureOutputPath = candidateLectureOutputPaths.find((candidatePath) =>
    fs.existsSync(candidatePath),
  );

  if (!lectureOutputPath) {
    response
      .status(404)
      .send(`Lecture output for lesson "${safeLessonId}" not found.`);
    return;
  }

  response.sendFile(lectureOutputPath);
}

function getRouteParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function resolveLessonLectureFilesDirectoryPath(
  lessonId: string | undefined,
): string | null {
  const safeLessonId = lessonId ?? "";
  const candidateLectureFilesDirectoryPaths = [
    path.join(
      projectRootPath,
      '_output',
      'src',
      'lessons',
      safeLessonId,
      'lecture_files',
    ),
    path.join(
      projectRootPath,
      '_output',
      'lessons',
      safeLessonId,
      'lecture_files',
    ),
  ];

  return (
    candidateLectureFilesDirectoryPaths.find((candidatePath) =>
      fs.existsSync(candidatePath),
    ) ?? null
  );
}

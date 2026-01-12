import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const outputRoot = path.join(projectRoot, '_output');
const lectureOutputRelativeUrl = '/_output/src/slides/lecture.html';
const lectureOutputPath = path.join(outputRoot, 'src', 'slides', 'lecture.html');

const app = express();
const port = Number(process.env.PORT || 3000);

app.use('/public', express.static(path.join(projectRoot, 'public')));
app.use('/_output', express.static(outputRoot));
app.use(express.static(projectRoot));

app.get('/', (_request, response) => {
  response.redirect(lectureOutputRelativeUrl);
});

app.get('/lecture.html', (_request, response) => {
  response.sendFile(lectureOutputPath);
});

app.get('/teacher', (_request, response) => {
  response.sendFile(path.join(projectRoot, 'public', 'teacher.html'));
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
  console.log(`Lecture deck: http://localhost:${port}${lectureOutputRelativeUrl}`);
  console.log(`Teacher dashboard: http://localhost:${port}/teacher`);
});

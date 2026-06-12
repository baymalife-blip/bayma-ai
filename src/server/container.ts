// Composition root: единая точка сборки провайдеров (аналог NestJS-модуля с DI).
// Контроллеры (route-хендлеры) импортируют готовые синглтоны отсюда.
import { StorageService } from './common/storage.service';
import { UsersService } from './users/users.service';
import { AuthService } from './auth/auth.service';
import { ProjectsService } from './projects/projects.service';
import { UploadsService } from './uploads/uploads.service';
import { CodesService } from './codes/codes.service';
import { ClaudeService } from './generation/claude.service';
import { PassportService } from './generation/passport.service';
import { GenerationService } from './generation/generation.service';
import { NetlifyService } from './deploy/netlify.service';

const storage = new StorageService();
const users = new UsersService(storage);
const auth = new AuthService(users);
const projects = new ProjectsService(storage);
const uploads = new UploadsService(storage);
const codes = new CodesService(storage, users);
const claude = new ClaudeService();
const passport = new PassportService(storage, claude);
const generation = new GenerationService(users, claude, passport);
const netlify = new NetlifyService(storage);

export const services = {
  storage,
  users,
  auth,
  projects,
  uploads,
  codes,
  claude,
  passport,
  generation,
  netlify,
};

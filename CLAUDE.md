# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

AllMovies is a serverless Angular 12.2 client app (TypeScript ~4.3, RxJS 6) for searching and tracking movies, series and people. It uses TMDB/OMDb for data and Dropbox for persistence.

## Commands

- `npm start`: dev server on http://localhost:4242 (`npm run mobile` serves on 0.0.0.0 for device testing)
- `npm run build`: production build into `dist/`
- `npm run lint`: gts (ESLint) for TS, plus stylelint for SCSS
- `npm run fix`: Prettier, stylelint --fix, gts fix
- `npm run compile`: type-check only (`tsc --noEmit -p src/tsconfig.app.json`)

Pre-commit (husky) runs lint-staged: `eslint --max-warnings 0 --fix` on `*.ts`, Prettier on everything, stylelint on `*.scss`. The hook also **refuses commits unless the git email contains "gmail"**; the fix is `git config include.path "../.gitconfig"`.

## Lint / TS rules worth knowing

- `strict: false`, but `noUnusedLocals`, `noUnusedParameters`, `noImplicitOverride` and `noImplicitReturns` are on.
- Explicit return types are required on functions and methods (`explicit-function-return-type`); expressions and `ngOnInit`/`ngOnDestroy`/`ngOnChanges` are exempt.
- `complexity` max is 18, `arrow-body-style: as-needed`, `no-duplicate-imports`, and unused args are errors.

## Architecture

**No backend.** Dropbox acts as the database (`service/dropbox.service.ts`, paths in `constant/dropbox.ts`):

- `user.json` holds all users.
- Each user has `ex_<userId>.json` (movies), `tv_<userId>.json` (series) and `tag_<userId>.json` (tags).
- `MyDatasService<T>` (movies/series) and `MyTagsService` do read-modify-write on these files. `AuthService` handles users and login.

**Layers** (all under `src/app/`):

- `service/`: low-level calls to TMDB, OMDb and Dropbox, plus cross-cutting services (auth, toast, title, lang, error handling via `global-error-handler.ts` and `server-error.interceptor.ts`).
- `shared/map*.ts`: static mapper classes (`MapMovie`, `MapSerie`, `MapPerson`, `MapSeason`, `MapList`) that turn raw API JSON into typed models (`model/`). Don't parse raw API payloads in components.
- `manager/`: stateful entity access built on `AbstractService<T, ID>` (`abstract.manager.ts`). Route param → `BehaviorSubject` id → `distinctUntilChanged` → `switchMap(findById)` → `shareReplay(1)`, and it re-fetches when the `TranslateService` language changes. Detail components should go through managers (`MovieManager`, `SerieManager`, `SeasonManager`), not call services directly.
- `application-modules/`: feature modules (dashboard, discover, movie-detail, serie-detail, person-detail, datas, tags, release, login).
- `shared/`: reusable components, directives and pipes in `SharedModule`, plus `urlBuilder.ts` for API URLs.
- `styles/`: global SCSS. Component styles should use `_variables.scss` and the mixins from `_imports.scss`.

**Async style:** the current branch (`feat/remove-promise`) is migrating services from Promises to Observables. New code should return `Observable`s, not Promises.

## i18n

All user-facing strings go through ngx-translate. Add every key to both `src/assets/i18n/en.json` and `src/assets/i18n/fr.json`.

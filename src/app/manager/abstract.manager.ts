import {ParamMap} from '@angular/router';
import {TranslateService} from '@ngx-translate/core';
import {BehaviorSubject, EMPTY, Observable} from 'rxjs';
import {
  shareReplay,
  distinctUntilChanged,
  switchMap,
  filter,
  map,
  startWith,
  catchError,
} from 'rxjs/operators';
import {DetailConfig} from '../model/model';

export abstract class AbstractService<T, ID> {
  private readonly id$ = new BehaviorSubject<ID>(undefined);
  private readonly item$ = this.id$.pipe(
    // Before filter so that resetting to undefined lets the same id through again
    distinctUntilChanged(
      (prev, curr) => !!prev && !!curr && this.equals(prev, curr)
    ),
    filter(id => !!id),
    // Catch inside switchMap: a failed fetch must not error item$, which is shared by every subscriber
    switchMap(id =>
      this.findById(id).pipe(
        catchError((err: unknown) => {
          // Already toasted by the service
          console.error(err);
          // Forget the failed id so requesting it again retries the fetch
          this.id$.next(undefined);
          return EMPTY;
        })
      )
    ),
    shareReplay(1)
  );

  protected readonly lang$ = this.translate.onLangChange.asObservable().pipe(
    map(e => e.lang),
    startWith(this.translate.currentLang),
    distinctUntilChanged(),
    shareReplay(1)
  );

  constructor(
    private readonly findById: (id: ID) => Observable<T>,
    private readonly equals: (prev: ID, curr: ID) => boolean,
    private readonly translate: TranslateService
  ) {}

  listen(): Observable<T> {
    return this.item$;
  }

  public listenParam(
    paramMap: Observable<ParamMap>,
    key: string
  ): Observable<number> {
    return paramMap.pipe(
      map((params: ParamMap) => +params.get(key)),
      filter(id => id !== undefined)
    );
  }

  protected update(id: ID): void {
    this.id$.next(id);
  }

  public abstract find(
    id$: Observable<number>,
    ...args: DetailConfig[]
  ): Observable<T>;
}

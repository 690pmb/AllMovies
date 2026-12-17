import {TranslateService} from '@ngx-translate/core';
import {Observable, forkJoin} from 'rxjs';
import {map} from 'rxjs/operators';
import {Component, OnInit, Input, Output, EventEmitter} from '@angular/core';

import {Data} from './../../../../model/data';
import {DetailConfig, ImageSize} from './../../../../model/model';
import {MovieSearchService} from '../../../../service/movie-search.service';
import {MovieService} from '../../../../service/movie.service';
import {SerieService} from '../../../../service/serie.service';

@Component({
  selector: 'app-search-data',
  templateUrl: './search-data.component.html',
  styleUrls: ['./search-data.component.scss'],
})
export class SearchDataComponent<T extends Data> implements OnInit {
  @Input() adult!: boolean;
  @Output() selected = new EventEmitter<T[]>();
  @Output() movie = new EventEmitter<boolean>();
  getData: (term: string, lang: string) => Observable<Data[]>;
  imageSize = ImageSize;
  isMovie = true;

  constructor(
    private movieSearchService: MovieSearchService,
    private movieService: MovieService,
    private serieService: SerieService,
    private translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.getData = (term: string, lang: string): Observable<Data[]> =>
      this.isMovie
        ? this.movieSearchService.search(term, this.adult, lang)
        : this.serieService.search(term, lang);
  }

  add(item: T): void {
    const lang = this.translate.currentLang === 'fr' ? 'en' : 'fr';
    forkJoin([
      this.fetchData(item.id, lang, this.isMovie),
      this.fetchData(item.id, this.translate.currentLang, this.isMovie),
    ]).subscribe({
      next: (data: T[]) => {
        this.movie.emit(this.isMovie);
        this.selected.emit(data);
      },
      // Already toasted by the service
      error: (err: unknown) => console.error(err),
    });
  }

  fetchData(id: number, lang: string, isMovie: boolean): Observable<T> {
    const config: DetailConfig = {
      img: false,
      credit: false,
      similar: false,
      keywords: false,
      video: false,
      reco: false,
      release: false,
      titles: false,
      external: !isMovie,
      lang,
    };
    let result: Observable<Data>;
    if (this.isMovie) {
      result = this.movieService.getMovie(id, config, false);
    } else {
      result = this.serieService.getSerie(id, config, false);
    }
    return result.pipe(
      map((d: T) => {
        d.lang_version = lang;
        return d;
      })
    );
  }
}

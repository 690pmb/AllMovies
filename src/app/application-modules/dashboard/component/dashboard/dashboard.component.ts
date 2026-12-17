import {BreakpointObserver} from '@angular/cdk/layout';
import {TranslateService, LangChangeEvent} from '@ngx-translate/core';
import {SwiperOptions} from 'swiper';
import {Component, OnInit, OnDestroy} from '@angular/core';
import {Subscription} from 'rxjs';

import {take} from 'rxjs/operators';
import {Movie} from '../../../../model/movie';
import {Serie} from './../../../../model/serie';
import {Person} from '../../../../model/person';
import {ImageSize} from '../../../../model/model';
import {Url} from '../../../../constant/url';
import {Constants} from './../../../../constant/constants';
import {MovieService} from '../../../../service/movie.service';
import {SerieService} from '../../../../service/serie.service';
import {PersonService} from '../../../../service/person.service';
import {TitleService} from '../../../../service/title.service';

@Component({
  selector: 'app-dashboard',
  styleUrls: ['./dashboard.component.scss'],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit, OnDestroy {
  imageSize = ImageSize;
  movies: Movie[] = [];
  series: Serie[] = [];
  persons: Person[] = [];

  // Common config for the 3 swipers
  swiperConfig: SwiperOptions = {
    a11y: {enabled: true},
    keyboard: true,
    mousewheel: true,
    slidesPerView: 5,
    scrollbar: false,
    navigation: true,
    pagination: false,
    centeredSlides: false,
    zoom: false,
    touchEventsTarget: 'wrapper',
  };

  direction: 'horizontal' | 'vertical' = 'horizontal';
  slidesPerView: number | 'auto' = 5;
  swiperReady = true;

  subs: Subscription[] = [];
  Url = Url;
  pageMovies = 1;
  pageSeries = 1;
  pagePersons = 1;

  constructor(
    private movieService: MovieService,
    private serieService: SerieService,
    private personService: PersonService,
    private translate: TranslateService,
    private title: TitleService,
    private breakpointObserver: BreakpointObserver
  ) {}

  ngOnInit(): void {
    this.title.setTitle('');
    this.getTopMovies(this.translate.currentLang);
    this.getTopSeries(this.translate.currentLang);
    this.getToPersons(this.translate.currentLang);
    this.subs.push(
      this.translate.onLangChange.subscribe((event: LangChangeEvent) => {
        this.pageMovies = 1;
        this.pageSeries = 1;
        this.pagePersons = 1;
        this.getTopMovies(event.lang);
        this.getTopSeries(event.lang);
        this.getToPersons(event.lang);
      })
    );
    this.subs.push(
      this.breakpointObserver
        .observe([Constants.MEDIA_MAX_700])
        .subscribe(result => {
          const isMobile = result.breakpoints[Constants.MEDIA_MAX_700];
          const newDirection = isMobile ? 'vertical' : 'horizontal';
          if (newDirection !== this.direction) {
            this.direction = newDirection;
            this.slidesPerView = isMobile ? 'auto' : 5;

            this.swiperReady = false;
            setTimeout(() => (this.swiperReady = true));
          }
        })
    );
  }

  getTopMovies(language: string): void {
    this.movieService
      .getPopularMovies(language)
      .pipe(take(1))
      .subscribe({
        next: movies => (this.movies = movies),
        // Already toasted by the service
        error: (err: unknown) => console.error(err),
      });
  }

  getTopSeries(language: string): void {
    this.serieService
      .getPopularSeries(language)
      .pipe(take(1))
      .subscribe({
        next: series => (this.series = series),
        // Already toasted by the service
        error: (err: unknown) => console.error(err),
      });
  }

  getToPersons(language: string): void {
    this.personService
      .getPopularPersons(language)
      .pipe(take(1))
      .subscribe({
        next: persons => (this.persons = persons),
        // Already toasted by the service
        error: (err: unknown) => console.error(err),
      });
  }

  nextMovies(): void {
    this.pageMovies += 1;
    this.movieService
      .getPopularMovies(this.translate.currentLang, this.pageMovies)
      .pipe(take(1))
      .subscribe({
        next: movies => (this.movies = this.movies.concat(movies)),
        // Already toasted by the service
        error: (err: unknown) => console.error(err),
      });
  }

  nextSeries(): void {
    this.pageSeries += 1;
    this.serieService
      .getPopularSeries(this.translate.currentLang, this.pageSeries)
      .pipe(take(1))
      .subscribe({
        next: series => (this.series = this.series.concat(series)),
        // Already toasted by the service
        error: (err: unknown) => console.error(err),
      });
  }

  nextPersons(): void {
    this.pagePersons += 1;
    this.personService
      .getPopularPersons(this.translate.currentLang, this.pagePersons)
      .pipe(take(1))
      .subscribe({
        next: persons => (this.persons = this.persons.concat(persons)),
        // Already toasted by the service
        error: (err: unknown) => console.error(err),
      });
  }

  ngOnDestroy(): void {
    this.subs.forEach(subscription => subscription.unsubscribe());
  }
}

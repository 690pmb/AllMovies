import {TranslateService} from '@ngx-translate/core';
import {BreakpointObserver} from '@angular/cdk/layout';
import {
  faPlus,
  faMinus,
  faChevronCircleRight,
} from '@fortawesome/free-solid-svg-icons';
import {Component, OnInit, OnDestroy} from '@angular/core';
import {Subscription} from 'rxjs';
import {SwiperOptions} from 'swiper';
import {map} from 'rxjs/operators';

import {Constants} from './../../../constant/constants';
import {Utils} from './../../../shared/utils';
import {Season} from './../../../model/season';
import {ImageSize} from './../../../model/model';
import {SerieManager} from '../../../manager/serie.manager';

@Component({
  selector: 'app-seasons',
  templateUrl: './seasons.component.html',
  styleUrls: ['./seasons.component.scss'],
})
export class SeasonsComponent implements OnInit, OnDestroy {
  overviewId?: number;
  overview?: string;
  swiperConfig: SwiperOptions = {
    a11y: {enabled: true},
    keyboard: true,
    mousewheel: true,
    scrollbar: false,
    navigation: true,
    pagination: false,
    centeredSlides: false,
    zoom: false,
    touchEventsTarget: 'wrapper',
  };

  direction: 'horizontal' | 'vertical' = 'horizontal';
  swiperReady = true;
  imageSize = ImageSize;
  faChevronCircleRight = faChevronCircleRight;
  faPlus = faPlus;
  faMinus = faMinus;

  seasons$ = this.serieManager.listen().pipe(
    map(s => s.seasons),
    map(seasons =>
      seasons.sort((a, b) =>
        Utils.compare(a.seasonNumber, b.seasonNumber, true)
      )
    )
  );

  subs: Subscription[] = [];

  constructor(
    private breakpointObserver: BreakpointObserver,
    public translate: TranslateService,
    private serieManager: SerieManager
  ) {}

  ngOnInit(): void {
    this.subs.push(
      this.breakpointObserver
        .observe([Constants.MEDIA_MAX_700, Constants.MEDIA_MAX_1400])
        .subscribe(result => {
          const newDirection = result.breakpoints[Constants.MEDIA_MAX_700]
            ? 'vertical'
            : 'horizontal';
          if (newDirection !== this.direction) {
            this.swiperConfig.direction = newDirection;
            this.swiperReady = false;
            setTimeout(() => (this.swiperReady = true));
          }
          if (
            result.breakpoints[Constants.MEDIA_MAX_1400] &&
            result.breakpoints[Constants.MEDIA_MAX_700]
          ) {
            this.swiperConfig.slidesPerView = 1;
          } else if (
            result.breakpoints[Constants.MEDIA_MAX_1400] &&
            !result.breakpoints[Constants.MEDIA_MAX_700]
          ) {
            this.swiperConfig.slidesPerView = 4;
          } else {
            this.swiperConfig.slidesPerView = 8;
          }
        })
    );
  }

  setOverview(season: Season): void {
    if (
      !this.overviewId ||
      !this.overview ||
      (this.overviewId !== season.id && this.overview !== season.overview)
    ) {
      this.overview = season.overview;
      this.overviewId = season.id;
    } else {
      this.overviewId = undefined;
      this.overview = undefined;
    }
  }

  ngOnDestroy(): void {
    this.subs.forEach(subscription => subscription.unsubscribe());
  }
}

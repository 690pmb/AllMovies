import {
  faChevronCircleLeft,
  faImage,
  faArrowCircleLeft,
  faArrowCircleRight,
} from '@fortawesome/free-solid-svg-icons';
import {ActivatedRoute, Router} from '@angular/router';
import {Component} from '@angular/core';
import {TranslateService} from '@ngx-translate/core';
import {combineLatest} from 'rxjs';
import {tap, map} from 'rxjs/operators';

import {TitleService} from '../../../service/title.service';
import {Utils} from '../../../shared/utils';
import {SerieManager} from '../../../manager/serie.manager';
import {SeasonManager} from '../../../manager/season.manager';

@Component({
  selector: 'app-season-detail',
  templateUrl: './season-detail.component.html',
  styleUrls: ['./season-detail.component.scss'],
})
export class SeasonDetailComponent {
  isImagesVisible = false;

  faChevronCircleLeft = faChevronCircleLeft;
  faImage = faImage;
  faArrowCircleLeft = faArrowCircleLeft;
  faArrowCircleRight = faArrowCircleRight;

  serie$ = this.serieManager
    .find(this.serieManager.listenParam(this.route.paramMap, 'id'))
    .pipe(tap(s => this.title.setTitle(s.title)));

  season$ = this.seasonManager
    .find(this.serieManager.listenParam(this.route.paramMap, 'season'))
    .pipe(
      // New object: the season is cached by SeasonManager, mutating it would add the posters again on each visit
      map(season => ({
        ...season,
        images: [
          ...season.images,
          ...season.episodes.map(e => e.poster),
        ].filter(i => Utils.isNotBlank(i)),
      }))
    );

  // Managers replay the last item, which may belong to another serie/season (e.g. after a failed load)
  loading$ = combineLatest([
    this.serieManager.listenParam(this.route.paramMap, 'id'),
    this.serieManager.listenParam(this.route.paramMap, 'season'),
    this.serie$,
    this.season$,
  ]).pipe(
    map(
      ([id, seasonNumber, serie, season]) =>
        !serie ||
        !season ||
        id !== serie.id ||
        seasonNumber !== season.seasonNumber
    )
  );

  constructor(
    private serieManager: SerieManager,
    private seasonManager: SeasonManager,
    protected translate: TranslateService,
    private route: ActivatedRoute,
    private router: Router,
    private title: TitleService
  ) {}

  navigate(serieId: number, seasonNumber?: number): void {
    this.router.navigate([
      `serie/${serieId}${seasonNumber ? `/${seasonNumber}` : ''}`,
    ]);
  }
}

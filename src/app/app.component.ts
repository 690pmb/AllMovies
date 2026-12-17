import {Component, OnInit} from '@angular/core';
import {TranslateService} from '@ngx-translate/core';
import {mergeMap} from 'rxjs/operators';

import {Data} from './model/data';
import {TabsService} from './service/tabs.service';
import {AuthService} from './service/auth.service';
import {MyDatasService} from './service/my-datas.service';
import {MyTagsService} from './service/my-tags.service';
import {MenuService} from './service/menu.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit {
  constructor(
    private tabsService: TabsService,
    private auth: AuthService,
    private myDatasService: MyDatasService<Data>,
    private myTagsService: MyTagsService,
    private translate: TranslateService,
    private menuService: MenuService
  ) {}

  ngOnInit(): void {
    this.menuService.event$.subscribe(event => {
      this.tabsService.onNavigation(event);
      window.scrollTo(0, 0);
    });
    this.auth.getCurrentUser().subscribe(user => {
      if (user) {
        this.myDatasService
          .getAll(true)
          .pipe(mergeMap(d => this.myDatasService.removeDuplicate(d, true)))
          // Already toasted by DropboxService
          .subscribe({error: (err: unknown) => console.error(err)});
        this.myDatasService
          .getAll(false)
          .pipe(mergeMap(d => this.myDatasService.removeDuplicate(d, false)))
          // Already toasted by DropboxService
          .subscribe({error: (err: unknown) => console.error(err)});
        this.myTagsService.getAll();
        this.translate.use(user.lang.code);
      } else {
        this.myDatasService.next([], true);
        this.myDatasService.next([], false);
        this.myTagsService.myTags$.next([]);
      }
    });
  }
}

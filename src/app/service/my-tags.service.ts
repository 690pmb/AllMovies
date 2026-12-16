import {Injectable} from '@angular/core';
import {BehaviorSubject, Observable, of} from 'rxjs';
import {map, switchMap, tap, catchError, take} from 'rxjs/operators';

import {DropboxService} from './dropbox.service';
import {AuthService} from './auth.service';
import {Level} from '../model/model';
import {Tag} from '../model/tag';
import {CapitalizeWordPipe} from '../shared/pipes/capitalizeWord.pipe';
import {Dropbox} from '../constant/dropbox';
import {UtilsService} from './utils.service';
import {ToastService} from './toast.service';
import {Utils} from '../shared/utils';

@Injectable({
  providedIn: 'root',
})
export class MyTagsService {
  myTags$: BehaviorSubject<Tag[]> = new BehaviorSubject<Tag[]>([]);

  constructor(
    private dropboxService: DropboxService<Tag>,
    private auth: AuthService,
    private serviceUtils: UtilsService,
    private toast: ToastService,
    private capitalize: CapitalizeWordPipe
  ) {}

  static tagsToBlob(tags: Tag[]): Blob {
    const theJSON = '[' + tags.map(tag => Tag.toJson(tag)).join(',') + ']';
    return new Blob([theJSON], {type: 'text/json'});
  }

  getFileName(): Observable<string> {
    return this.auth.user$.pipe(
      map(
        user =>
          `${Dropbox.DROPBOX_TAG_FILE}${user.id}${Dropbox.DROPBOX_FILE_SUFFIX}`
      ),
      take(1)
    );
  }

  getAll(): void {
    this.getFileName()
      .pipe(
        switchMap((fileName: string) =>
          this.dropboxService.downloadFile(fileName)
        ),
        tap((tags: Tag[]) => {
          console.log('tags:', tags);
          this.myTags$.next(tags);
        }),
        catchError(this.serviceUtils.handleObsError)
      )
      .subscribe();
  }

  add(toAdd: Tag): Observable<Tag | undefined> {
    let tempTagList: Tag[] = [];
    let fileName: string;
    return this.getFileName().pipe(
      switchMap((file: string) => {
        fileName = file;
        return this.dropboxService.downloadRaw(fileName);
      }),
      map((tagsFromFile: string) => {
        let tagList: Tag[] = [];
        if (tagsFromFile && tagsFromFile.trim().length > 0) {
          tagList = <Tag[]>JSON.parse(tagsFromFile);
        }
        tagList.sort(Utils.compareObject);
        toAdd.id = tagList.length > 0 ? tagList[tagList.length - 1].id + 1 : 1;
        toAdd.label = this.capitalize.transform(toAdd.label);
        tagList.push(toAdd);
        return tagList;
      }),
      switchMap((list: Tag[]) => {
        if (list && list.length !== 0) {
          tempTagList = list;
          return this.dropboxService.overwriteFile(
            MyTagsService.tagsToBlob(list),
            fileName
          );
        } else {
          return of(undefined);
        }
      }),
      map((res: any) => {
        console.log(res);
        if (res) {
          console.log('myTags', tempTagList);
          this.myTags$.next(tempTagList);
          this.toast.open(Level.success, 'toast.tags_added');
        }
        return toAdd;
      }),
      catchError(err => {
        this.serviceUtils.handleError(err);
        return of(undefined);
      })
    );
  }

  remove(idToRemove: number[]): void {
    let tempTagList: Tag[] = [];
    let fileName: string;
    this.getFileName()
      .pipe(
        switchMap((file: string) => {
          fileName = file;
          return this.dropboxService.downloadFile(fileName);
        }),
        switchMap((tagList: Tag[]) => {
          if (idToRemove.length > 0) {
            idToRemove.forEach(
              (id: number) =>
                (tagList = tagList.filter((tag: Tag) => tag.id !== id))
            );
            tempTagList = tagList;
            return this.dropboxService.overwriteFile(
              MyTagsService.tagsToBlob(tagList),
              fileName
            );
          } else {
            return of(undefined);
          }
        }),
        tap((res: any) => {
          console.log(res);
          if (res) {
            this.myTags$.next(tempTagList);
            this.toast.open(Level.success, 'toast.tags_removed', {
              size: idToRemove.length,
            });
          }
        }),
        catchError(this.serviceUtils.handleObsError)
      )
      .subscribe();
  }

  updateTag(tag: Tag): Observable<boolean> {
    let tempTagList: Tag[] = [];
    let fileName: string;
    return this.getFileName().pipe(
      switchMap((file: string) => {
        fileName = file;
        return this.dropboxService.downloadRaw(fileName);
      }),
      switchMap((tagsFromFile: string) => {
        let tagList: Tag[] = [];
        if (tagsFromFile && tagsFromFile.trim().length > 0) {
          tagList = <Tag[]>JSON.parse(tagsFromFile);
        }
        tagList.splice(tagList.map(t => t.id).indexOf(tag.id), 1, tag);
        tagList.sort(Utils.compareObject);
        tempTagList = tagList;
        return this.dropboxService.overwriteFile(
          MyTagsService.tagsToBlob(tagList),
          fileName
        );
      }),
      map((res: any) => {
        console.log(res);
        this.myTags$.next(tempTagList);
        this.toast.open(Level.success, 'toast.tags_updated');
        return true;
      }),
      catchError(err => {
        this.serviceUtils.handleError(err);
        return of(false);
      })
    );
  }

  replaceTags(tagsToReplace: Tag[]): Observable<boolean> {
    let tempTagList: Tag[] = [];
    let fileName: string;
    return this.getFileName().pipe(
      switchMap((file: string) => {
        fileName = file;
        return this.dropboxService.downloadFile(fileName);
      }),
      switchMap((tagList: Tag[]) => {
        tagList = tagList.filter(
          (m: Tag) => !tagsToReplace.map((tag: Tag) => tag.id).includes(m.id)
        );
        tagList.push(...tagsToReplace);
        tagList.sort(Utils.compareObject);
        tempTagList = tagList;
        return this.dropboxService.overwriteFile(
          MyTagsService.tagsToBlob(tagList),
          fileName
        );
      }),
      map((res: any) => {
        console.log(res);
        this.myTags$.next(tempTagList);
        this.toast.open(Level.success, 'toast.tags_updated', {
          size: tagsToReplace.length,
        });
        return true;
      }),
      catchError(err => {
        this.serviceUtils.handleError(err);
        return of(false);
      })
    );
  }
}

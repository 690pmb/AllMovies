import {Injectable} from '@angular/core';
import * as Dropbox from 'dropbox';
import {Observable, from, of} from 'rxjs';
import {map, catchError, switchMap} from 'rxjs/operators';

import {UtilsService} from './utils.service';
import {Dropbox as DropboxConstante} from '../constant/dropbox';

@Injectable({
  providedIn: 'root',
})
export class DropboxService<T> {
  constructor(private serviceUtils: UtilsService) {}

  private readonly dbx = new Dropbox.Dropbox({
    accessToken: DropboxConstante.DROPBOX_TOKEN,
  });

  private getPath(fileName: string): string {
    return DropboxConstante.DROPBOX_FOLDER + fileName;
  }

  overwriteFile(
    fichier: Blob,
    fileName: string
  ): Observable<Dropbox.files.FileMetadata> {
    return from(
      this.dbx.filesUpload({
        path: this.getPath(fileName),
        contents: fichier,
        mode: {
          '.tag': 'overwrite',
        },
      })
    ).pipe(
      map(r => r.result),
      catchError(this.serviceUtils.handleObsError)
    );
  }

  createFile(fichier: Object, fileName: string): Observable<void> {
    return from(
      this.dbx.filesUpload({path: this.getPath(fileName), contents: fichier})
    ).pipe(
      map(() => {}),
      catchError(this.serviceUtils.handleObsError)
    );
  }

  downloadFile(fileName: string): Observable<T[]> {
    return this.downloadRaw(fileName).pipe(
      map(content => {
        // Strict parse, not Utils.parseJson: callers write back what they read,
        // so falling back to [] on corrupt content would overwrite the file
        try {
          return content ? <T[]>JSON.parse(content) : [];
        } catch (err) {
          this.serviceUtils.handleError(err);
          throw err;
        }
      })
    );
  }

  downloadRaw(fileName: string): Observable<string> {
    return from(
      this.dbx.filesDownload({
        path: this.getPath(fileName),
      })
    ).pipe(
      // Dropxbox doesn't provide a correct typing on this
      switchMap((response: any) => (<File>response.result.fileBlob).text()),
      // A user file that was never created reads as empty, so callers start a new list.
      // Only not_found: any other error must fail, or a read-modify-write would overwrite the file.
      catchError((err: unknown) =>
        DropboxService.isNotFound(err)
          ? of('')
          : this.serviceUtils.handleObsError(err)
      )
    );
  }

  // Structural check rather than instanceof: the SDK may be bundled twice (module/browser builds)
  private static isNotFound(err: unknown): boolean {
    const response = <
      Dropbox.DropboxResponseError<Dropbox.Error<Dropbox.files.DownloadError>>
    >err;
    const error = response?.error?.error;
    return (
      response?.status === 409 &&
      error?.['.tag'] === 'path' &&
      error.path['.tag'] === 'not_found'
    );
  }
}

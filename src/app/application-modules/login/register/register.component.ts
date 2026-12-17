import {Component, OnInit, OnDestroy} from '@angular/core';
import {Subscription} from 'rxjs';
import * as crypto from 'crypto-js';
import {ActivatedRoute} from '@angular/router';

import {User} from '../../../model/user';
import {Lang} from '../../../model/model';
import {AuthService} from '../../../service/auth.service';
import {TitleService} from '../../../service/title.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
})
export class RegisterComponent implements OnInit, OnDestroy {
  name: string;
  password: string;
  question: string;
  answer: string;
  message: string;
  lang: Lang;

  subs: Subscription[] = [];

  constructor(
    private auth: AuthService,
    private title: TitleService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.subs.push(
      this.route.queryParams.subscribe(params => {
        this.name = params.name ? params.name : '';
      })
    );
  }

  register(): void {
    this.title.setTitle('title.login');
    this.message = undefined;
    if (this.name && this.password && this.question && this.answer) {
      this.auth.isUserExist(this.name).subscribe({
        next: resp => {
          if (resp) {
            this.message = 'login.register.already_exist';
          } else {
            const user = new User(
              0,
              this.name,
              false,
              crypto.SHA512(this.password).toString(),
              this.question,
              crypto.SHA512(this.answer).toString(),
              this.lang
            );
            this.auth.register(user);
          }
        },
        // Already toasted by DropboxService
        error: (err: unknown) => console.error(err),
      });
    }
  }

  ngOnDestroy(): void {
    this.subs.forEach(subscription => subscription.unsubscribe());
  }
}

import {Component, OnInit, OnDestroy} from '@angular/core';
import {Router} from '@angular/router';
import * as crypto from 'crypto-js';
import {Subscription} from 'rxjs';

import {User} from './../../../model/user';
import {AuthService} from '../../../service/auth.service';
import {TitleService} from '../../../service/title.service';

@Component({
  selector: 'app-change-question',
  templateUrl: './change-question.component.html',
  styleUrls: ['./change-question.component.scss'],
})
export class ChangeQuestionComponent implements OnInit, OnDestroy {
  oldQuestion?: string;
  oldAnswer!: string;
  newQuestion!: string;
  newAnswer!: string;
  message!: string;
  user!: User;
  subs: Subscription[] = [];

  constructor(
    private auth: AuthService,
    private router: Router,
    private title: TitleService
  ) {}

  ngOnInit(): void {
    this.title.setTitle('title.profile');
    this.subs.push(
      this.auth.user$.subscribe(user => {
        if (user) {
          this.user = user;
          this.oldQuestion = user.question;
        }
      })
    );
  }

  change(): void {
    this.message = '';
    if (crypto.SHA512(this.oldAnswer).toString() !== this.user.answer) {
      this.message = 'login.wrong_answer';
    } else {
      this.user.question = this.newQuestion;
      this.user.answer = crypto.SHA512(this.newAnswer).toString();
      this.auth.updateUser(this.user).subscribe({
        next: () => this.router.navigate(['/login/profile']),
        // Already toasted by DropboxService
        error: (err: unknown) => console.error(err),
      });
    }
  }

  ngOnDestroy(): void {
    this.subs.forEach(subscription => subscription.unsubscribe());
  }
}

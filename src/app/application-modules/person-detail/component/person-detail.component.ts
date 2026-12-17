import {Component, OnInit, OnDestroy} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {TranslateService, LangChangeEvent} from '@ngx-translate/core';
import {
  faAtom,
  faPlusSquare,
  faMinusSquare,
  faImage,
} from '@fortawesome/free-solid-svg-icons';
import {EMPTY, Subscription, combineLatest} from 'rxjs';
import {catchError, map, startWith, switchMap} from 'rxjs/operators';

import {DropDownChoice, ImageSize} from './../../../model/model';
import {Person} from '../../../model/person';
import {Job} from './../../../constant/job';
import {Url} from '../../../constant/url';
import {Meta} from '../../../constant/meta';
import {Utils} from '../../../shared/utils';
import {Data} from '../../../model/data';
import {PersonService} from '../../../service/person.service';
import {TitleService} from '../../../service/title.service';

@Component({
  selector: 'app-person-detail',
  styleUrls: ['./person-detail.component.scss'],
  templateUrl: './person-detail.component.html',
})
export class PersonDetailComponent implements OnInit, OnDestroy {
  person!: Person;
  isImagesVisible = false;
  scrollTo!: HTMLElement;
  listMoviesOrder: DropDownChoice[] = [];
  knownFor: Data[] = [];

  subs: Subscription[] = [];
  Url = Url;
  imageSize = ImageSize;
  Meta = Meta;
  faAtom = faAtom;
  faPlusSquare = faPlusSquare;
  faMinusSquare = faMinusSquare;
  faImage = faImage;

  constructor(
    private personService: PersonService,
    private route: ActivatedRoute,
    private router: Router,
    private translate: TranslateService,
    private title: TitleService
  ) {}

  ngOnInit(): void {
    this.subs.push(
      combineLatest([
        this.route.paramMap.pipe(map(params => +params.get('id'))),
        this.translate.onLangChange.pipe(
          map((event: LangChangeEvent) => event.lang),
          startWith(this.translate.currentLang)
        ),
      ])
        .pipe(
          // Catch inside switchMap so one failed load doesn't end the stream
          switchMap(([id, lang]) =>
            this.personService.getPerson(id, lang, true).pipe(
              catchError((err: unknown) => {
                // Already toasted by PersonService
                console.error(err);
                return EMPTY;
              })
            )
          )
        )
        .subscribe(person => this.handlePerson(person))
    );
  }

  handlePerson(person: Person): void {
    this.person = person;
    const actor = new DropDownChoice(
      Job.actor,
      this.groupByType(person.asActor)
    );
    const director = new DropDownChoice(
      Job.director,
      this.groupByType(person.asDirector)
    );
    const producer = new DropDownChoice(
      Job.producer[0],
      this.groupByType(person.asProducer)
    );
    const screenplay = new DropDownChoice(
      Job.screenwriter[0],
      this.groupByType(person.asScreenplay)
    );
    const compositor = new DropDownChoice(
      Job.compositor[0],
      this.groupByType(person.asCompositors)
    );
    const novel = new DropDownChoice(
      Job.novelist[0],
      this.groupByType(person.asNovel)
    );
    const other = new DropDownChoice(
      Job.other,
      this.groupByType(person.asOther)
    );
    switch (person.knownFor) {
      case 'Acting': {
        this.listMoviesOrder = [
          this.showBoth(actor),
          director,
          producer,
          screenplay,
          novel,
          compositor,
          other,
        ];
        this.getKnownFor(person.asActor, true);
        break;
      }
      case 'Directing': {
        this.listMoviesOrder = [
          this.showBoth(director),
          producer,
          actor,
          screenplay,
          novel,
          compositor,
          other,
        ];

        this.getKnownFor(person.asDirector, false);
        break;
      }
      case 'Sound': {
        this.listMoviesOrder = [
          this.showBoth(compositor),
          actor,
          director,
          producer,
          screenplay,
          novel,
          other,
        ];
        this.getKnownFor(person.asCompositors, false);
        break;
      }
      case 'Writing': {
        this.listMoviesOrder = [
          this.showBoth(screenplay),
          novel,
          director,
          producer,
          actor,
          compositor,
          other,
        ];
        this.getKnownFor([...person.asScreenplay, ...person.asNovel], false);
        break;
      }
      case 'Production': {
        this.listMoviesOrder = [
          this.showBoth(producer),
          director,
          actor,
          screenplay,
          novel,
          compositor,
          other,
        ];
        this.getKnownFor(person.asProducer, false);
        break;
      }
      default: {
        console.log('default', person.knownFor);
        this.listMoviesOrder = [
          actor,
          director,
          producer,
          screenplay,
          novel,
          compositor,
          other,
        ];
        this.getKnownFor(person.asOther, false);
        break;
      }
    }
    this.title.setTitle(person.name);
  }

  showBoth(choice: DropDownChoice): DropDownChoice {
    return new DropDownChoice(
      choice.label_key,
      new Map(choice.value).set('show', ['both'])
    );
  }

  groupByType(credits: any[]): Map<string, any[]> {
    const result = new Map<string, any[]>();
    result.set('serie', []);
    result.set('movie', []);
    credits.forEach(c => {
      if (c.isMovie) {
        result.get('movie').push(c);
      } else {
        result.get('serie').push(c);
      }
    });
    if (result.get('movie').length > 0) {
      result.set('show', ['movie']);
    } else if (result.get('serie').length > 0) {
      result.set('show', ['serie']);
    } else {
      result.set('show', ['none']);
    }
    return result;
  }

  getKnownFor(data: Data[], removeBlankCharacter: boolean): void {
    this.knownFor = Utils.sortData(
      data.filter(
        d =>
          Utils.isNotBlank(d.affiche) &&
          (!removeBlankCharacter || Utils.isNotBlank(d.character))
      ),
      {active: 'vote_count', direction: 'desc'}
    ).slice(0, 6);
  }

  discover(): void {
    this.router.navigate(['discover'], {
      queryParams: {people: JSON.stringify([this.person.id])},
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach(subscription => subscription.unsubscribe());
  }
}

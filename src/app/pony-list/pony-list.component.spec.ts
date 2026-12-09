import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { Page } from '../pagination';
import { Pony } from '../pony.service';
import { PonyListComponent } from './pony-list.component';

const BASE_URL = 'http://localhost:8000/v1/ponies';

const FIRST_PAGE: Page<Pony> = {
  count: 6,
  next: `${BASE_URL}?limit=5&offset=5`,
  previous: null,
  results: [
    { id: 1, is_available: true, name: 'Adorable Alfy' },
    { id: 2, is_available: false, name: 'Brave Barbara' },
    { id: 3, is_available: false, name: 'Cuddly Charlie' },
    { id: 4, is_available: true, name: 'Devious Deborah' },
    { id: 5, is_available: true, name: 'Extreme Ernest' },
  ],
};

const SECOND_PAGE: Page<Pony> = {
  count: 6,
  next: null,
  previous: `${BASE_URL}?limit=5`,
  results: [
    { id: 6, is_available: true, name: 'Furious Fanny' },
  ],
};

const SEARCH_PAGE: Page<Pony> = {
  count: 1,
  next: null,
  previous: null,
  results: [
    { id: 1, is_available: true, name: 'Adorable Alfy' },
  ],
};

describe('PonyListComponent', () => {
  let fixture: ComponentFixture<PonyListComponent>;
  let httpMock: HttpTestingController;

  function element<T extends Element>(selector: string): T {
    return fixture.nativeElement.querySelector(selector);
  }

  function ponyNames(): (string | undefined)[] {
    return Array.from(fixture.nativeElement.querySelectorAll('div.pony'))
      .map(el => (el as HTMLElement).textContent?.trim());
  }

  function respond(url: string, page: Page<Pony>) {
    httpMock.expectOne({ method: 'GET', url }).flush(page);
    fixture.detectChanges();
  }

  function search(text: string) {
    const input = element<HTMLInputElement>('input');
    input.value = text;
    input.dispatchEvent(new Event('input'));
  }

  function selectAvailability(index: number) {
    const select = element<HTMLSelectElement>('select');
    select.selectedIndex = index;
    select.dispatchEvent(new Event('change'));
  }

  beforeEach(async () => {
    vi.useFakeTimers();

    await TestBed.configureTestingModule({
      imports: [PonyListComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);

    fixture = TestBed.createComponent(PonyListComponent);
    fixture.detectChanges();
    respond(BASE_URL, FIRST_PAGE);
  });

  afterEach(() => {
    httpMock.verify();
    vi.useRealTimers();
  });

  it('should render the first page', () => {
    expect(ponyNames()).toEqual([
      'Adorable Alfy',
      'Brave Barbara',
      'Cuddly Charlie',
      'Devious Deborah',
      'Extreme Ernest',
    ]);

    const available = Array.from(fixture.nativeElement.querySelectorAll('div.pony'))
      .map(el => (el as HTMLElement).classList.contains('available'));
    expect(available).toEqual([true, false, false, true, true]);

    expect(element('app-paginator span').textContent?.trim()).toBe('6 results');
  });

  it('should navigate with the paginator buttons', () => {
    const [previous, next] = Array.from(
      fixture.nativeElement.querySelectorAll('app-paginator button')
    ) as HTMLButtonElement[];

    next.click();
    respond(`${BASE_URL}?limit=5&offset=5`, SECOND_PAGE);
    expect(ponyNames()).toEqual(['Furious Fanny']);

    previous.click();
    respond(`${BASE_URL}?limit=5`, FIRST_PAGE);
    expect(ponyNames()).toHaveLength(5);
  });

  it('should search after a debounce delay', () => {
    search('alf');
    vi.advanceTimersByTime(199);
    httpMock.expectNone(() => true);

    vi.advanceTimersByTime(1);
    respond(`${BASE_URL}?search=alf`, SEARCH_PAGE);
    expect(ponyNames()).toEqual(['Adorable Alfy']);
  });

  it('should send a single request for successive changes', () => {
    search('a');
    vi.advanceTimersByTime(100);
    search('al');
    vi.advanceTimersByTime(100);
    search('alf');
    vi.advanceTimersByTime(200);

    respond(`${BASE_URL}?search=alf`, SEARCH_PAGE);
  });

  it('should filter by availability', () => {
    selectAvailability(1);
    vi.advanceTimersByTime(200);
    respond(`${BASE_URL}?is_available=true`, FIRST_PAGE);

    selectAvailability(2);
    vi.advanceTimersByTime(200);
    respond(`${BASE_URL}?is_available=false`, FIRST_PAGE);

    selectAvailability(0);
    vi.advanceTimersByTime(200);
    respond(BASE_URL, FIRST_PAGE);
  });

  it('should combine search and availability filters', () => {
    search('alf');
    selectAvailability(1);
    vi.advanceTimersByTime(200);

    respond(`${BASE_URL}?is_available=true&search=alf`, SEARCH_PAGE);
  });

  it('should cancel a pending request when the filter changes', () => {
    search('a');
    vi.advanceTimersByTime(200);
    const pending = httpMock.expectOne(`${BASE_URL}?search=a`);

    search('alf');
    vi.advanceTimersByTime(200);
    expect(pending.cancelled).toBe(true);

    respond(`${BASE_URL}?search=alf`, SEARCH_PAGE);
    expect(ponyNames()).toEqual(['Adorable Alfy']);
  });
});

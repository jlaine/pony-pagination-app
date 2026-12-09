import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { Page } from './pagination';
import { Pony, PonyService } from './pony.service';

describe('PonyService', () => {
  let service: PonyService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(PonyService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should retrieve first page of results - no filter', () => {
    const response: Page<Pony> = {
      count: 21,
      next: 'http://localhost:8000/v1/ponies?limit=5&offset=5',
      previous: null,
      results: [
        { id: 1, is_available: true, name: 'Adorable Alfy' },
        { id: 2, is_available: false, name: 'Brave Barbara' },
      ],
    };
    let page: Page<Pony> | undefined;
    service.list().subscribe(p => page = p);

    httpMock.expectOne({
      method: 'GET',
      url: 'http://localhost:8000/v1/ponies'
    }).flush(response);

    expect(page).toEqual(response);
  });

  it('should retrieve next page of results', () => {
    const response: Page<Pony> = {
      count: 21,
      next: 'http://localhost:8000/v1/ponies?limit=5&offset=10',
      previous: 'http://localhost:8000/v1/ponies?limit=5',
      results: [
        { id: 6, is_available: true, name: 'Furious Fanny' },
      ],
    };
    let page: Page<Pony> | undefined;
    service.list('http://localhost:8000/v1/ponies?limit=5&offset=5').subscribe(p => page = p);

    httpMock.expectOne({
      method: 'GET',
      url: 'http://localhost:8000/v1/ponies?limit=5&offset=5'
    }).flush(response);

    expect(page).toEqual(response);
  });

  it('should retrieve first page of results - with filter', () => {
    const response: Page<Pony> = {
      count: 1,
      next: null,
      previous: null,
      results: [
        { id: 1, is_available: true, name: 'Adorable Alfy' },
      ],
    };
    let page: Page<Pony> | undefined;
    service.list({
      search: 'alf',
      is_available: true,
    }).subscribe(p => page = p);

    httpMock.expectOne({
      method: 'GET',
      url: 'http://localhost:8000/v1/ponies?is_available=true&search=alf'
    }).flush(response);

    expect(page).toEqual(response);
  });

  it('should omit null filter values', () => {
    service.list({
      is_available: null,
      search: 'alf',
    }).subscribe();

    httpMock.expectOne({
      method: 'GET',
      url: 'http://localhost:8000/v1/ponies?search=alf'
    }).flush({ count: 0, next: null, previous: null, results: [] });
  });
});

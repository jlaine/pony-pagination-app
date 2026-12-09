import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Page } from '../pagination';
import { PaginatorComponent } from './paginator.component';

describe('PaginatorComponent', () => {
  let component: PaginatorComponent;
  let fixture: ComponentFixture<PaginatorComponent>;
  let emitted: string[];

  function render(page: Page<unknown> | null) {
    fixture.componentRef.setInput('page', page);
    fixture.detectChanges();
  }

  function buttons(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('button'));
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaginatorComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(PaginatorComponent);
    component = fixture.componentInstance;
    emitted = [];
    component.pageChange.subscribe((url: string) => emitted.push(url));
  });

  it('should render nothing without a page', () => {
    render(null);

    expect(fixture.nativeElement.querySelector('.container')).toBeNull();
  });

  it('should render the result count', () => {
    render({ count: 21, next: null, previous: null, results: [] });

    expect(fixture.nativeElement.querySelector('span').textContent.trim()).toBe('21 results');
  });

  it('should disable both buttons on a single page', () => {
    render({ count: 1, next: null, previous: null, results: [] });

    const [previous, next] = buttons();
    expect(previous.disabled).toBe(true);
    expect(next.disabled).toBe(true);
  });

  it('should emit the next page URL', () => {
    render({
      count: 21,
      next: 'http://localhost:8000/v1/ponies?limit=5&offset=5',
      previous: null,
      results: [],
    });

    const [previous, next] = buttons();
    expect(previous.disabled).toBe(true);
    expect(next.disabled).toBe(false);

    next.click();
    expect(emitted).toEqual(['http://localhost:8000/v1/ponies?limit=5&offset=5']);
  });

  it('should emit the previous page URL', () => {
    render({
      count: 21,
      next: null,
      previous: 'http://localhost:8000/v1/ponies?limit=5&offset=15',
      results: [],
    });

    const [previous, next] = buttons();
    expect(previous.disabled).toBe(false);
    expect(next.disabled).toBe(true);

    previous.click();
    expect(emitted).toEqual(['http://localhost:8000/v1/ponies?limit=5&offset=15']);
  });
});

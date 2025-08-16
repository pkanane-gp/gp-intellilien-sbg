import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransactionsTillComponent } from './transactions-till.component';

describe('TransactionsTillComponent', () => {
  let component: TransactionsTillComponent;
  let fixture: ComponentFixture<TransactionsTillComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransactionsTillComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TransactionsTillComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OfflineProcessingComponent } from './offline-processing.component';

describe('OfflineProcessingComponent', () => {
  let component: OfflineProcessingComponent;
  let fixture: ComponentFixture<OfflineProcessingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OfflineProcessingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OfflineProcessingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

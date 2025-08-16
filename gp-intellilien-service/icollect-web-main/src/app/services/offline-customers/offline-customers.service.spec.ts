import { TestBed } from '@angular/core/testing';

import { OfflineCustomersService } from './offline-customers.service';

describe('OfflineCustomersService', () => {
  let service: OfflineCustomersService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(OfflineCustomersService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

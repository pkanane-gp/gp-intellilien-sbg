import { TestBed } from '@angular/core/testing';

import { OfflineTransactionsService } from './offline-transactions.service';

describe('OfflineTransactionsService', () => {
  let service: OfflineTransactionsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(OfflineTransactionsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

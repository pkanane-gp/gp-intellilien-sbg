import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { v4 as uuidv4 } from 'uuid';
import { environment } from '../../../../environment/environment';
import { OfflineCustomersService } from '../../../services/offline-customers/offline-customers.service';
import { catchError, EMPTY } from 'rxjs';
import { HelpersService } from '../../../services/shared/helpers.service';
import { GlobalsService } from '../../../services/shared/globals.service';
import { SystemSettings } from '../../../types/general';

@Component({
  selector: 'app-offline-processing',
  imports: [],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './offline-processing.component.html',
  styleUrl: './offline-processing.component.css'
})
export class OfflineProcessingComponent {


  constructor(
    private offlineCustomerService: OfflineCustomersService,
    protected helpers: HelpersService,
    private globalsService: GlobalsService,
  ){
    this.settings = this.globalsService.getSettings()

  }

  settings!: SystemSettings;
  

  selectedTab: number = 0;



  ngOnInit(){
    this.getOfflineCustomers()
  }
  ngAfterViewInit(){
    this.OfflineCustomersTableEl = document.getElementById('OfflineCustomersTable');
    this.OfflineCustomersTableEl?.setAttribute("options", JSON.stringify(this.offlineCustomersTable))
    this.OfflineCustomersTableEl?.setAttribute('loading', 'true')

  }

  selectTab(index: number): void {
    this.selectedTab = index;
  }

  doSomething(event: any){
    console.log(event)
  }

  // ..................................................
  // ..................................................
  // Offline Customers Logic
  // ...................
  // Variables
  // ...................

  // Table Element
  OfflineCustomersTableEl: Element | null = null;
  offlineCustomers: any;
  editOfflineCustomer: any;

  offlineCustomersTable: any = {
    type: "stripped",
    columns: [
      { field: "name", header: "Name", sortable: false, },
      { field: "bankAccountNumber", header: "Account Number", sortable: false, },
      { field: "email", header: "Email", sortable: false, },
      { field: "phoneNumber", header: "Phone Number", sortable: false, },
      { field: "createdAt", header: "Created At", sortable: false, },
      { field: "updatedAt", header: "Updated At", sortable: false, },
      { field: "", header: "Action", type: "raw", data: `
        <div class="action">
          <a href="javascript:void(0);" class="dropdown-parent pointer p-link">
              <span class="u-icon">dots-v</span>
          </a>
          <div class="dropdown-child">
              <ul>
                  <li style="text-decoration:none" class="pointer link-like" data-event="xTableCustomEditAction">Edit</li>
                  <li class="pointer {$ROW['active'] === 'true' ? '' : 'd-none'}" data-event="xTableCustomChangeStatus">{$ROW['active'] === 'true' ? 'Deactivate' : ''}</li>
              </ul>
          </div>
        </div>
        ` },
    ],
    rows: [],
    pagination: {
      paginationType: "client",
      numberPerPage: 10,
      position: "left",
      totalDataSize: 200,
      numberPerPageOptions: [10, 20, 50]
    }
  }

  



  // ...................
  // Functions
  // ...................
  getOfflineCustomers(){
    this.OfflineCustomersTableEl?.setAttribute('loading', 'true')

    let url = `${environment.ICOLLECT_API_URL}/offline-customers?traceId=${uuidv4()}`

    this.offlineCustomerService.getOfflineCustomers( url, {}).pipe(
      catchError((error) => {
        this.helpers.triggerToast(error?.error?.data?.uiMessage, "Analytics", "error")
        this.OfflineCustomersTableEl?.setAttribute('loading', 'false')


        return EMPTY
      })
    ).subscribe((data: any) => {
      this.offlineCustomers = data.data.map((customer: any) => ({...customer, active: `${ customer.active ? 'true':'false' }` }))

      this.OfflineCustomersTableEl?.setAttribute("options", JSON.stringify({...this.offlineCustomersTable, rows: this.offlineCustomers}))
      this.OfflineCustomersTableEl?.setAttribute('loading', 'false')

    })
  }

  showEditOfflineCustomerModal(event: any){

    this.helpers.triggerPopup("#editOfflineCustomer")
  }

  
  // ..................................................
  // ..................................................
  // Exempted Offline Customers Logic
  // ...................
  // Variables
  // ...................
  exemptedOfflineCustomersTable: any = {
    type: "stripped",
    columns: [
      { field: "name", header: "Name", sortable: false, },
      { field: "bankAccountNumber", header: "Account Number", sortable: false, },
      { field: "email", header: "Email", sortable: false, },
      { field: "phoneNumber", header: "Phone Number", sortable: false, },
      { field: "createdAt", header: "Created At", sortable: false, },
      { field: "updatedAt", header: "Updated At", sortable: false, },
      { field: "", header: "Action", sortable: false, },
    ],
    rows: [],
    pagination: {
      paginationType: "client",
      numberPerPage: 10,
      position: "left",
      totalDataSize: 200,
      numberPerPageOptions: [10, 20, 50]
    }
  }

  // ...................
  // Functions
  // ...................

  // ..................................................
  // ..................................................
  // Invalid Transactions Logic
  // ...................
  // Variables
  // ...................
  invalidTransactionTable: any = {
    type: "stripped",
    columns: [
      { field: "batchId", header: "Batch ID", sortable: false, },
      { field: "accountId", header: "Processing Date", sortable: false, },
      { field: "errors", header: "Errors", sortable: false, },
      { field: "accountId", header: "Account Name", sortable: false, },
      { field: "accountId", header: "Account Number", sortable: false, },
      { field: "accountId", header: "Narration", sortable: false, },
      { field: "accountId", header: "Holding Account", sortable: false, },
      { field: "accountId", header: "Posting Date", sortable: false, },
      { field: "", header: "Action", sortable: false, },

    ],
    rows: [],
    pagination: {
      paginationType: "client",
      numberPerPage: 10,
      position: "left",
      totalDataSize: 200,
      numberPerPageOptions: [10, 20, 50]
    }
  }

  // ...................
  // Functions
  // ...................

  // ..................................................
  // ..................................................
  // Successful Transactions Logic
  // ...................
  // Variables
  // ...................
  successfulTransactionsTable: any = {
    type: "stripped",
    columns: [
      { field: "accountId", header: "Account ID", sortable: false, },

    ],
    rows: [],
    pagination: {
      paginationType: "client",
      numberPerPage: 10,
      position: "left",
      totalDataSize: 200,
      numberPerPageOptions: [10, 20, 50]
    }
  }

  // ...................
  // Functions
  // ...................

  // ..................................................
  // ..................................................
  // Transactrions History Logic
  // ...................
  // Variables
  // ...................

  // ...................
  // Functions
  // ...................
}

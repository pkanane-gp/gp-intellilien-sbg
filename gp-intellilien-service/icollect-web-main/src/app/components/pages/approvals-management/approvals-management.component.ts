import { Component, CUSTOM_ELEMENTS_SCHEMA, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TabsComponent } from "../../shared/tabs/tabs.component";
import { TabComponent } from '../../shared/tab/tab.component';
import { v4 as uuidv4 } from 'uuid';
import { StepsComponent } from '../../shared/steps/steps.component';
import { StepDirective } from '../../shared/steps/step.directive';
import { environment } from '../../../../environment/environment';
import { ApprovalsService } from '../../../services/approvals/approvals.service';
import { catchError, EMPTY, firstValueFrom, forkJoin, Observable, switchMap, tap, map } from 'rxjs';
import { HelpersService } from '../../../services/shared/helpers.service';





@Component({
  selector: 'app-approvals-management',
  imports: [CommonModule, TabsComponent, TabComponent],
  templateUrl: './approvals-management.component.html',
  styleUrl: './approvals-management.component.css',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ApprovalsManagementComponent {
  pendingRequestData: any;
  approvedRequestData: any;
  declinedRequestData: any;
  expiredRequestData: any;
  isPendingRequestFiltered = false;
  isApprovedRequestFiltered = false;
  isDeclinedRequestFiltered = false;
  isExpiredRequestFiltered = false;

  constructor(
    private approvalsService: ApprovalsService,
    private helpers: HelpersService,
  ) {}

  getManagePendingRequestsTableEl: Element | null = null;
  getManageApprovedRequestsTableEl: Element | null = null;
  getManageDeclinedRequestsTableEl: Element | null = null;
  getManageExpiredRequestsTableEl: Element | null = null;


  baseManagePendingRequestsTableEl: any = {
    type: "stripped",
    columns: [
      { field: "dateCreated", header: "Date created"},
      { field: "transactionID", header: "Transaction ID"},
      { field: "type", header: "Type"},
      { field: "merchant", header: "Merchant"},
      { field: "amount", header: "Amount"},
      { field: "requestor", header: "Requestor"},
      { field: "reason", header: "Reason"},
      // { field: "status", header: "Status"},
      {
        field: "", header: "Action", type: "raw", data: `
        <div class="action">
          <a href="javascript:void(0);" class="dropdown-parent pointer p-link">
              <span class="u-icon">dots-v</span>
          </a>
          <div class="dropdown-child">
              <ul>
                  <li class="pointer" data-event="xTableCustomViewPendingRequest" data-popup-trigger="#pending-approval-popup"><a>View</a></li>
                  <li class="pointer" data-event="xTableCustomApproveRequest"><a>Approve</a></li>
                  <li class="pointer" data-event="xTableCustomDeclineRequest"><a>Decline</a></li>
              </ul>
          </div>
        </div>
        ` },
    ],
    rows: [
      {dateCreated: "2022-07-18 08:30:01", transactionID: "090-hdjs-326-jkl", type: "Transaction Reversal Request", merchant: "KNUST", amount: "5000.00", requestor: "John Doe(Branch Name)", reason: "Wrong payment"},
      {dateCreated: "2023-08-18 09:30:01", transactionID: "091-hdjs-326-jkl", type: "Transaction Reversal Request", merchant: "Ashesi", amount: "6000.00", requestor: "Jane Doe(Branch Name)", reason: "Wrong payment"},
      {dateCreated: "2024-09-18 10:30:01", transactionID: "092-hdjs-326-jkl", type: "Transaction Reversal Request", merchant: "Central", amount: "7000.00", requestor: "Lynn Doe(Branch Name)", reason: "Wrong payment"}
    ],
    pagination: {
      paginationType: "client",
      numberPerPage: 10,
      position: "left",
      totalDataSize: 200,
      numberPerPageOptions: [10, 20, 50]
    }
  }
  
  baseManageApprovedRequestsTableEl: any = {
    type: "stripped",
    columns: [
      { field: "authorizedDate", header: "Authorized Date"},
      { field: "transactionID", header: "Transaction ID"},
      { field: "merchant", header: "Merchant"},
      { field: "amount", header: "Amount"},
      { field: "authorizer", header: "Authorizer"},
      { field: "reason", header: "Reason"},
      {
        field: "", header: "Action", type: "raw", data: `
        <div class="action">
          <a href="javascript:void(0);" class="dropdown-parent pointer p-link">
              <span class="u-icon">dots-v</span>
          </a>
          <div class="dropdown-child">
              <ul>
                  <li class="pointer" data-event="xTableCustomViewApprovedrequest" data-popup-trigger="#approved-request-popup"><a>View</a></li>
              </ul>
          </div>
        </div>
        ` },
    ],
    rows: [
      {authorizedDate: "2022-07-18 08:30:01", transactionID: "090-hdjs-326-jkl", merchant: "KNUST", amount: "5000.00", authorizer: "John Doe(Branch Name)", reason: "Wrong payment"}
    ],
    pagination: {
      paginationType: "client",
      numberPerPage: 10,
      position: "left",
      totalDataSize: 200,
      numberPerPageOptions: [10, 20, 50]
    }
  }

  baseManageDeclinedRequestsTableEl: any = {
    type: "stripped",
    columns: [
      { field: "authorizedDate", header: "Authorized Date"},
      { field: "transactionID", header: "Transaction ID"},
      { field: "merchant", header: "Merchant"},
      { field: "amount", header: "Amount"},
      { field: "authorizer", header: "Authorizer"},
      { field: "reason", header: "Reason"},
      {
        field: "", header: "Action", type: "raw", data: `
        <div class="action">
          <a href="javascript:void(0);" class="dropdown-parent pointer p-link">
              <span class="u-icon">dots-v</span>
          </a>
          <div class="dropdown-child">
              <ul>
                  <li class="pointer" data-event="xTableCustomViewDeclinedrequest" data-popup-trigger="#declined-request-popup"><a>View</a></li>
              </ul>
          </div>
        </div>
        ` },
    ],
    rows: [
      {authorizedDate: "2022-07-18 08:30:01", transactionID: "090-hdjs-326-jkl", merchant: "KNUST", amount: "5000.00", authorizer: "John Doe(Branch Name)", reason: "Wrong payment"}
    ],
    pagination: {
      paginationType: "client",
      numberPerPage: 10,
      position: "left",
      totalDataSize: 200,
      numberPerPageOptions: [10, 20, 50]
    }
  }

  baseManageExpiredRequestsTableEl: any = {
    type: "stripped",
    columns: [
      { field: "expiryDate", header: "Expiry Date"},
      { field: "transactionID", header: "Transaction ID"},
      { field: "type", header: "Type"},
      { field: "merchant", header: "Merchant"},
      { field: "amount", header: "Amount"},
      { field: "requestor", header: "Requestor"},
      { field: "reason", header: "Reason"},
      { field: "status", header: "Status"},
      {
        field: "", header: "Action", type: "raw", data: `
        <div class="action">
          <a href="javascript:void(0);" class="dropdown-parent pointer p-link">
              <span class="u-icon">dots-v</span>
          </a>
          <div class="dropdown-child">
              <ul>
                  <li class="pointer" data-event="xTableCustomViewExpiredrequest" data-popup-trigger="#expired-request-popup"><a>View</a></li>
              </ul>
          </div>
        </div>
        ` },
    ],
    rows: [
      {expiryDate: "2022-07-18 08:30:01", transactionID: "090-hdjs-326-jkl", type: "Transaction Reversal Request", merchant: "KNUST", amount: "5000.00", requestor: "John Doe(Branch Name)", reason: "Wrong payment", status: "Pending"}
    ],
    pagination: {
      paginationType: "client",
      numberPerPage: 10,
      position: "left",
      totalDataSize: 200,
      numberPerPageOptions: [10, 20, 50]
    }
  }


  ngOnInit(): void {
    this.getManagePendingRequestsTableEl = document.querySelectorAll(".pending-approvals-table")[0]
    this.getManagePendingRequestsTableEl?.setAttribute("options", JSON.stringify(this.baseManagePendingRequestsTableEl))
    // this.getManagePendingRequestsTableEl?.setAttribute("loading", "true")

    this.getManageApprovedRequestsTableEl = document.querySelectorAll(".approved-requests-table")[0]
    this.getManageApprovedRequestsTableEl?.setAttribute("options", JSON.stringify(this.baseManageApprovedRequestsTableEl))
    // this.getManageApprovedRequestsTableEl?.setAttribute("loading", "true")

    this.getManageDeclinedRequestsTableEl = document.querySelectorAll(".declined-requests-table")[0]
    this.getManageDeclinedRequestsTableEl?.setAttribute("options", JSON.stringify(this.baseManageDeclinedRequestsTableEl))
    this.getManageDeclinedRequestsTableEl?.setAttribute("loading", "true")

    this.getManageExpiredRequestsTableEl = document.querySelectorAll(".expired-requests-table")[0]
    this.getManageExpiredRequestsTableEl?.setAttribute("options", JSON.stringify(this.baseManageExpiredRequestsTableEl))
    // this.getManageDeclinedRequestsTableEl?.setAttribute("loading", "true")


    // this.fetchPendingRequests()
    this.fetchApprovedRequests()
    this.fetchDeclinedRequests()
  }

  defaultHeader = {}

  filterPendingRequests(event: any) {
    console.log(event);
  }

  filterApprovalRequests(requestType: string) {
    if (requestType === 'pending') {
      this.isPendingRequestFiltered = true;
    }

    if (requestType === 'approved') {
      this.isApprovedRequestFiltered = true;
    }

    if (requestType === 'declined') {
      this.isDeclinedRequestFiltered = true;
    }

    if (requestType === 'expired') {
      this.isExpiredRequestFiltered = true;
    }
  }

  clearDateFilter(requestType: string) {
    if (requestType === 'pending') {
      this.isPendingRequestFiltered = false;
      this.fetchPendingRequests()
    }

    if (requestType === 'approved') {
      this.isApprovedRequestFiltered = false;
      this.fetchApprovedRequests()
    }

    if (requestType === 'declined') {
      this.isDeclinedRequestFiltered = false;
      this.fetchDeclinedRequests()
    }

    if (requestType === 'expired') {
      this.isExpiredRequestFiltered = false;
    }  //TO Do fetch expired requests
  }

fetchPendingRequests() {
  this.approvalsService.getApprovals(`${environment.ICOLLECT_API_URL}/approvals?traceId=${uuidv4()}&searchBy=status:PENDING`, {
    headers: this.defaultHeader,
  }).pipe(
    catchError((error) => {
      this.helpers.triggerToast(error?.error?.data?.uiMessage, "Approvals", "error")
      // this.isFetchingMerchant = false

      return EMPTY
    })
  ).subscribe((data: any) => {

    console.log("pendinggggg: ", data)
    const approvalsTableData = data?.data?.map((item: any) => {
      return {
        transactionID: item?.transactionId,
        type: item?.requestType,
        merchant: item?.merchant,
        amount: item?.amount,
        requester: item?.requester,
        reason: item?.inputterReason,
        status: item?.status,
        dateCreated: item?.createdAt
      }})

      this.getManagePendingRequestsTableEl = document.querySelectorAll(".pending-approvals-table")[0];
        this.getManagePendingRequestsTableEl?.setAttribute("options", JSON.stringify({ ...this.baseManagePendingRequestsTableEl, rows: approvalsTableData}));

        this.getManagePendingRequestsTableEl?.setAttribute("loading", "false")

        const search = document.getElementById("pending-approvals-search") as HTMLInputElement;
        console.log("pending search", search.value)
        const table = document.querySelector(".pending-approvals-table") as HTMLElement;

        search.addEventListener("input", () => {
          table.setAttribute("search-options", JSON.stringify({
            searchKey: search.value,
            fields: [],
          }))
      })
  }) 
}

viewPendingRequest(event: any) {
  this.pendingRequestData = event.detail;
  this.helpers.triggerPopup("#view-request-popup")
}

openApproveRequestModal(event: any) {
  this.pendingRequestData = event.detail;
  this.helpers.triggerPopup("#approve-request-popup")
}

openDeclineRequestModal(event: any) {
  this.pendingRequestData = event.detail;
  this.helpers.triggerPopup("#decline-request-popup")
}

viewApprovedRequest(event: any) {
  this.approvedRequestData = event.detail;
  this.helpers.triggerPopup("#view-approved-request")
}

viewDeclinedRequest(event: any) {
  this.declinedRequestData = event.detail;
  this.helpers.triggerPopup("#view-declined-request")
}

viewExpiredRequest(event: any) {
  this.expiredRequestData = event.detail;
  this.helpers.triggerPopup("#view-expired-request")
}

fetchApprovedRequests() {
  this.approvalsService.getApprovals(`${environment.ICOLLECT_API_URL}/approvals?traceId=${uuidv4()}&searchBy=status:APPROVED`, {
    headers: this.defaultHeader,
  }).pipe(
    catchError((error) => {
      this.helpers.triggerToast(error?.error?.data?.uiMessage, "Approvals", "error")
      // this.isFetchingMerchant = false

      return EMPTY
    })
  ).subscribe((data: any) => {

    console.log("approvedddd: ", data)
    const approvalsTableData = data?.data?.map((item: any) => {
      return {
        transactionID: item?.transactionId,
        requestType: item?.requestType,
        merchant: item?.merchant,
        amount: item?.amount,
        requester: item?.requester,
        inputterReason: item?.inputterReason,
        authorizer: item?.authorizer,
        reason: item?.approverReason,
        status: item?.status,
        createdAt: item?.createdAt,
        authorizedDate: item?.updatedAt
      }})

      // this.getManageApprovedRequestsTableEl = document.querySelectorAll(".approved-requests-table")[0];
      //   this.getManageApprovedRequestsTableEl?.setAttribute("options", JSON.stringify({ ...this.baseManageApprovedRequestsTableEl, rows: approvalsTableData}));

        this.getManageApprovedRequestsTableEl?.setAttribute("loading", "false")

        const search = document.getElementById("approved-requests-search") as HTMLInputElement;
        const table = document.querySelector(".approved-requests-table") as HTMLElement;

        search.addEventListener("input", () => {
          table.setAttribute("search-options", JSON.stringify({
            searchKey: search.value,
            fields: [],
          }))
      })
  }) 
}

fetchDeclinedRequests() {
  this.approvalsService.getApprovals(`${environment.ICOLLECT_API_URL}/approvals?traceId=${uuidv4()}&searchBy=status:APPROVED`, {
    headers: this.defaultHeader,
  }).pipe(
    catchError((error) => {
      this.helpers.triggerToast(error?.error?.data?.uiMessage, "Approvals", "error")

      return EMPTY
    })
  ).subscribe((data: any) => {
    console.log("declinedddd: ", data)
    const declinedRequestsTableData = data?.data?.map((item: any) => {
      return {
        transactionID: item?.transactionId,
        requestType: item?.requestType,
        merchant: item?.merchant,
        amount: item?.amount,
        requester: item?.requester,
        inputterReason: item?.inputterReason,
        authorizer: item?.authorizer,
        reason: item?.approverReason,
        status: item?.status,
        createdAt: item?.createdAt,
        authorizedDate: item?.updatedAt
      }})

      this.getManageDeclinedRequestsTableEl = document.querySelectorAll(".declined-requests-table")[0];
        this.getManageDeclinedRequestsTableEl?.setAttribute("options", JSON.stringify({ ...this.baseManageDeclinedRequestsTableEl, rows: declinedRequestsTableData}));

        this.getManageDeclinedRequestsTableEl?.setAttribute("loading", "false")

        const search = document.getElementById("declined-requests-search") as HTMLInputElement;
        const table = document.querySelector(".declined-requests-table") as HTMLElement;

        search.addEventListener("input", () => {
          table.setAttribute("search-options", JSON.stringify({
            searchKey: search.value,
            fields: [],
          }))
      })
  }) 
}

approveRequest() {
console.log("approveRequest")
}

declineRequest() {
  console.log("declineRequest")
}
}

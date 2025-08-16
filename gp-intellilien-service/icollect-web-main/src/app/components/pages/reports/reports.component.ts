import { Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';
import { v4 as uuidv4 } from 'uuid';
import { SelectComponent } from '../../shared/select/select.component';
import { environment } from '../../../../environment/environment';
import { MerchantsService } from '../../../services/merchants/merchants.service';
import { HelpersService } from '../../../services/shared/helpers.service';
import { catchError, EMPTY, firstValueFrom } from 'rxjs';
import { TransactionsService } from '../../../services/transactions/transactions.service';
import { BranchesService } from '../../../services/branches/branches.service';
import { PaymentMethodsService } from '../../../services/payment-methods/payment-methods.service';
import { ApprovalsService } from '../../../services/approvals/approvals.service';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ChartDataLabels from "chartjs-plugin-datalabels";
import html2canvas from 'html2canvas';
import Chart from 'chart.js/auto';
import { DatePipe, DecimalPipe } from '@angular/common';
import { PaymentsService } from '../../../services/payments/payments.service';
import { AnalyticsService } from '../../../services/analytics/analytics.service';
import { StatusesService } from '../../../services/shared/statuses.service';
import { CompactCurrencyPipe } from '../../../services/shared/compactCurrency';
import { GlobalsService } from '../../../services/shared/globals.service';
import { SystemSettings } from '../../../types/general';

Chart.register(ChartDataLabels);


@Component({
  selector: 'app-reports',
  imports: [FormsModule, SelectComponent, DatePipe, DecimalPipe, CompactCurrencyPipe],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.css'
})
export class ReportsComponent {




  constructor(
    private merchantsService: MerchantsService,
    private transactionsService: TransactionsService,
    protected helpers: HelpersService,
    private branchesService: BranchesService,
    private paymentMethodsService: PaymentMethodsService,
    private paymentsService: PaymentsService,
    private approvalsService: ApprovalsService,
    private analyticsService: AnalyticsService,
    private statusService: StatusesService,
    private globalsService: GlobalsService,
    private router: Router
  ) {
    this.settings = this.globalsService.getSettings()

    this.currencyDropdownOptions = [
      {
        label: this.settings.defaultCurrency,
        value: this.settings.defaultCurrency
      }
    ]
    this.selectedCurrency = this.currencyDropdownOptions[0].value
    this.isCurrencyValid = false
  }

  settings!: SystemSettings

  selectedModalTab = 0;

  transactionDateRange: any;
  carouselData: boolean = true;

  // Reversal modal
  reversalModal: any;
  reasonForReversal: any;
  reversalLoading: boolean= false;
  isReversalReasonValid: boolean = true;

  // Print Modal
  @ViewChild('receiptPDF', { static: false }) pdfElement!: ElementRef;
  printModal: any;
  receiptData: any;

  // Table Element
  PaymentModeTableEl: Element | null = null;
  ChannelsTableEl: Element | null = null;
  PaymentsTableEl: Element | null = null;
  AccountsTableEl: Element | null = null;
  TransactionsTableEl: Element | null = null;
  transactionModal: any;

  transactionsTableData: any;

  merchantLabels: any;
  selectedMerchantLabel: any;
  selectedTransactionsMerchantLabel: any;
  selectedOverviewMerchantLabel: any;
  selectedAccountsMerchantLabel: any;


  dataToExport: any;
  exportFormat: string = "Excel";
  exportFormatO: string = 'Excel';


  carouselDots: number = 0;
  intervalId: any;
  dropdownAttributes = {
    'height': '48px',
    'class': 'select-small bg-transparent',
    'dropdown-width': 'max(100%, max-content)'
  };



  // Period variables
  periodDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Select Period',
  };
  periodDropdownOptions: any = [
    {
      label: "This Year",
      value: "This Year"
    }
  ]


  transactionsStatus: any;


  // Branch dropdown variables
  branchDropdownOptions: any = [];
  transactionBranch: any;
  branchAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Branch',
    'searchable': 'true'
  }

  // Payment mode variables
  paymentModeOptions: any = [];
  transactionPaymentMode: any;
  paymentModeAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Payment mode'
  }

  selectedPeriod: any;


  // Merchant Variables
  merchantDropdownOptions: any = []

  transactionsMerchant: any;
  hasSelectedMerchant: boolean = false;

  ngAfterViewInit(): void {
    this.PaymentModeTableEl = document.getElementById('PaymentModeTable');
    this.PaymentModeTableEl?.setAttribute("options", JSON.stringify(this.paymentModeTable))

    this.ChannelsTableEl = document.getElementById('ChannelsTable');
    this.ChannelsTableEl?.setAttribute("options", JSON.stringify(this.channelsTable))

    this.PaymentsTableEl = document.getElementById('PaymentsTable');
    this.PaymentsTableEl?.setAttribute("options", JSON.stringify(this.paymentsTable))

    this.AccountsTableEl = document.getElementById('accountsTable');
    this.AccountsTableEl?.setAttribute("options", JSON.stringify(this.accountsTable))

    this.TransactionsTableEl = document.getElementById('transactionsTable');
    this.TransactionsTableEl?.setAttribute("options", JSON.stringify(this.transactionsTable))


    this.TransactionsTableEl?.setAttribute("loading", "true");


    this.getOverviewData()
  }

  ngOnInit() {
    // this.getSettings()
    this.getStatuses()
    this.getBranches()
    this.getFundingMethods()
    this.fetchMerchants()
    this.getMerchantLables()

    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const formatDate = (date: Date): string => {
      return date.toISOString().split('T')[0];
    };

    this.preSelectedDate = `${formatDate(yesterday)} to ${formatDate(today)}`;

    const dateSelector = document.getElementById('select_date1');
    dateSelector?.setAttribute("selected-value", this.preSelectedDate)




    // window.document.addEventListener("click", () => {
    //   console.log(this.selectedMerchantLabel, 2)
    // })
  }

  selectModalTab(index: number) {
    this.selectedModalTab = index;
  }

  exportTable(table: string) {
    if (table === "transactions") {
      // console.log(this.transactionsTableData.data)
      // this.dataToExport = {...this.transactionsTableData.data}
      // console.log(this.dataToExport)
      // this.dataToExport = this.reorderKeys(this.dataToExport, arragementOrder)
      // this.dataToExport = this.formatExcelForTransactions(this.dataToExport)
      const arragementOrder = [
        'transactionId',
        'paymentName',
        'description',
        'amountPaid',
        'amountDue',
        'fundingMethod',
        'channel',
        'branchName',
        'originatingAccount',
        'debitAccount',
        'creditAccount',
        'chequeBankName',
        'chequeNumber',
        'chequeSortCode',
        'suspenseAccount',
        'merchantName',
        'accountId',
        'accountName',
        'accountNumber',
        'payerName',
        'payerPhoneNumber',
        'payerEmail',
        'idType',
        'idNumber',
        'segmentCode',
        'receiptNumber',
        'narration',
        'status',
        'transactionTime',
        'valueDate',
        'servingTeller',
        'options'
      ]
      this.dataToExport = { ...this.transactionsTableData }
      // console.log(this.dataToExport)
      this.dataToExport = this.reorderKeys(this.dataToExport.data, arragementOrder)
      // this.dataToExport = this.formatExcelForTransactions(this.transactionsTableData.data)
      this.dataToExport = this.formatExcelForTransactions(this.dataToExport)
      this.downloadExport()
    } else if (table === "accounts") {
      // console.log(this.accountsTable)
      this.dataToExport = this.accountsTableData.data !== null ? this.accountsTableData.data : []
      if (this.dataToExport.length !== 0) {
        this.dataToExport = this.dataToExport.map((item: any) => ({
          ...item,
          individualPayments: item.individualPayments
            .map((p: any) => `- GHS ${p.amountPaid} on ${p.paymentDate}`)
            .join('\n')
        }));
      }

      this.dataToExport = this.formatExcelForAccounts(this.dataToExport)
      // console.log(this.accountsTable.rows, this.dataToExport)
      this.exportAccountsReportToXLS()
      // this.downloadExport()
    } else if (table === "overview") {

    }
  }

  formatExcelForTransactions(dataArray: any) {
    // console.log(dataArray)
    // console.log(this.selectedMerchantLabel)
    // console.log(this.transactionsMerchant)

    // First Transformation
    let newArray = dataArray.map((item: any) => {
      const newItem: any = {};
      for (const key in item) {
        let label: string;

        if (this.selectedTransactionsMerchantLabel[key] && this.selectedTransactionsMerchantLabel[key]?.alias) {
          label = this.selectedTransactionsMerchantLabel[key].alias;

          // Append (GHS) if it's an amount key and alias doesn't already include it
          if (key.toLowerCase().includes("amount") && !label.includes(`(${this.selectedCurrency})`)) {
            label += ` (${this.selectedCurrency})`; //add currency variable
          }

        } else {
          label = this.camelToTitle(key);

          if (key.toLowerCase().includes("amount")) {
            label += ` (${this.selectedCurrency})`;
          }

        }

        newItem[label] = item[key];

      }
      return newItem;
    })

    const keysToRemove = [
      'Receipt Information3',
      'Barcode',
      'Optional Field1',
      'Optional Field2',
      'Optional Field3',
      'Optional Field4',
      'Optional Field5',
      'Optional Field6',
      'Optional Field7',
      'Optional Field8',
      'Optional Field9',
      'Optional Field10',
      'Id',
      'Merchant Namespace',
      'Payment Id',
      'Merchant Reference',
      'Email Notification Sent',
      'Email Notification Message',
      'Email Notification Time',
      'Sms Notification Sent',
      'Sms Notification Message',
      "Sms Notification Time",
      "Receipt Information",
      "Receipt Information1",
      "Receipt Information2"
    ];
    keysToRemove.forEach(element => {
      newArray = this.removeKeyFromObjects(newArray, element)
      // console.log(element)
    });

    // console.log(newArray)
    return newArray
  }





  downloadExport() {
    if (this.exportFormat === "CSV") {
      // this.exportToCSV()
    } else if (this.exportFormat === "Excel") {
      this.exportToXLS()
    } else if (this.exportFormat === "PDF") {
      this.exportToPDF()
    }
  }


  // exportToCSV(){
  //   const csv = this.papa.unparse(this.dataToExport)

  //   const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  //   saveAs(blob, 'report.csv');
  //   // const link = document.createElement('a');
  //   // link.href = URL.createObjectURL(blob);
  //   // link.setAttribute('download', 'transactions_report.csv');
  //   // document.body.appendChild(link);
  //   // link.click();
  //   // document.body.removeChild(link);
  // }



  exportAnalyticsToXLSX() {
    // console.log()
  }

  exportToXLS() {
    // console.log(this.dataToExport, 2)
    const worksheet = XLSX.utils.json_to_sheet(this.dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');

    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
    saveAs(blob, `${this.selectedTransactionsMerchantLabel?.merchantName}-transactions-${this.getDateTime_YMD_HMS()}.xlsx`);
  }

  exportAccountsReportToXLS() {
    // console.log(this.dataToExport, 2)
    const worksheet = XLSX.utils.json_to_sheet(this.dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');

    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
    saveAs(blob, `${this.selectedAccountsMerchantLabel?.merchantName}-accounts-${this.getDateTime_YMD_HMS()}.xlsx`);
  }

  reorderKeys(dataArray: any[], keyOrder: string[]): any[] {
    return dataArray.map(item => {
      const reordered: any = {};

      // Add keys in the desired order first
      for (const key of keyOrder) {
        if (key in item) {
          reordered[key] = item[key];
        }
      }

      // Add any remaining keys not in the order list
      for (const key in item) {
        if (!keyOrder.includes(key)) {
          reordered[key] = item[key];
        }
      }

      return reordered;
    });
  }

  exportToPDF() {
    const doc = new jsPDF('l', 'pt');
    autoTable(doc, {
      head: [Object.keys(this.dataToExport[0])],
      body: this.dataToExport.map((item: any) => Object.values(item)),
    });
    doc.save('report.pdf');
  }

  // ..................................................
  // Overview Logic
  // ...................
  // Variables
  // ...................
  @ViewChild('paymentModeChartCanvas', { static: true }) paymentsChartCanvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('channelsChartCanvas', { static: true }) channelsChartCanvasRef!: ElementRef<HTMLCanvasElement>;
  paymentsChartInstance: Chart | null = null;
  channelsChartInstance: Chart | null = null;

  paymentModeTable: any = {
    type: "stripped",
    columns: [
      { field: "name", header: "Payment Name", sortable: false },
      { field: "value", header: "Amount", sortable: false },
    ],
    rows: [],
    pagination: {
      paginationType: "client",
      numberPerPage: 10,
      position: "left",
      totalDataSize: 200,
      numberPerPageOptions: [10, 20, 50]
    },
    config: {
      showTableHeader: true,
      showTableFooter: true,
    }
  }

  channelsTable: any = {
    type: "stripped",
    columns: [
      { field: "name", header: "Channel Name", sortable: false },
      { field: "value", header: "Amount", sortable: false },
    ],
    rows: [],
    pagination: {
      paginationType: "client",
      numberPerPage: 10,
      position: "left",
      totalDataSize: 200,
      numberPerPageOptions: [10, 20, 50]
    },
    config: {
      showTableHeader: true,
      showTableFooter: true,
    }
  }

  paymentsTable: any = {
    type: "stripped",
    columns: [
      { field: "name", header: "Name", sortable: true, },
      { field: "merchantName", header: "Merchant", sortable: false },
      { field: "amount", header: "Amount", sortable: false },
      { field: "mostUsedChannel", header: "Most Used Channel", sortable: false },
      { field: "mostUsedPaymentMode", header: "Most Used Payment Mode", sortable: false },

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

  preSelectedDate = "2024-09-09 to 2025-09-09";

  // - Merchant variables
  merchantDropdownOptionsO: any = [
    {
      label: "All Merchants",
      value: "all_merchants"
    }
  ];
  overviewMerchant: any = 'all_merchants';

  // - Status dropdown variables
  transactionsStatusO: any = "COMPLETED";

  // - Analytics variables
  analyticsData: any;
  analyticsMerchant: any;
  analyticsDate: any;


  currencyDropdownOptions: any = [];
  isFetchingCurrency: boolean = false;
  isCurrencyValid: boolean = true;
  selectedCurrency: any = '';
  currencyDropdownAttributes: any = {
    ...this.dropdownAttributes,
    'placeholder': 'Currency',
    // 'disabled' : '',
  };




  // ...................
  // Functions
  // ...................
  getOverviewData() {
    this.selectedOverviewMerchantLabel = this.merchantLabels?.data.find((namespace: any) => namespace.merchantNamespace === this.overviewMerchant)

    // activate loading states
    this.carouselData = true;
    this.PaymentModeTableEl?.setAttribute("loading", "true");
    this.ChannelsTableEl?.setAttribute("loading", "true");
    this.PaymentsTableEl?.setAttribute("loading", "true");

    let urlComponent = `${this.analyticsDate ? 'date:' + this.analyticsDate : ''}${this.transactionsStatusO ? ';status:' + this.transactionsStatusO : ''}${this.overviewMerchant ? ';merchantNamespace:' + (this.overviewMerchant === 'all_merchants' ? '' : this.overviewMerchant) : ''}`
    let url = `${environment.ICOLLECT_API_URL}/analytics?traceId=${uuidv4()}&searchBy=${encodeURIComponent(urlComponent)}`;

    this.analyticsService.getAnalytics(url, {
      headers: this.defaultHeader,
    }).pipe(
      catchError((error) => {
        this.helpers.triggerToast(error?.error?.data?.uiMessage, "Analytics", "error")
        this.isFetchingMerchant = false

        return EMPTY
      })
    ).subscribe((data: any) => {
      this.analyticsData = { ...(data?.data || {}) }
      // console.log(this.analyticsData, 2)
      this.ChannelsTableEl?.setAttribute("options", JSON.stringify({ ...this.channelsTable, rows: (this.analyticsData?.channels || []) }))
      this.PaymentModeTableEl?.setAttribute("options", JSON.stringify({ ...this.paymentModeTable, rows: (this.analyticsData?.paymentModes || []) }))
      this.PaymentsTableEl?.setAttribute("options", JSON.stringify({ ...this.paymentsTable, rows: (this.analyticsData?.payments || []) }))
      this.PaymentModeTableEl?.setAttribute("loading", "false")
      this.ChannelsTableEl?.setAttribute("loading", "false")
      this.PaymentsTableEl?.setAttribute("loading", "false")
      this.carouselData = false;

      setTimeout(() => {
        this.startCarousel()
      }, 1000)
    })
  }

  startCarousel() {
    // Get carousel component
    const carousel = document.querySelector(".carousel-slider") as HTMLElement
    const carouselChildren = document.querySelectorAll(".carousel .carousel-card").length
    // console.log(carousel, carouselChildren)
    let transformValue = 0;
    let carouselSlide = 0;

    this.intervalId = setInterval(() => {
      // console.log(carouselSlide)
      if (carouselSlide === carouselChildren - 3) {
        transformValue = 0;
        carouselSlide = 0;
        // console.log('why')
      } else {
        transformValue -= 27;
        carouselSlide++;
      }

      if (!this.carouselData) {
        carousel.style.transform = `translate(${transformValue}%)`;
        this.carouselDots = carouselSlide
      }
      // console.log(transformValue, carouselSlide)
    }, 4000)
  }

  stopCarousel() {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId)
      this.intervalId = null;
    }
  }

  clearOverviewFilters() {
    this.analyticsDate = undefined
    this.transactionsStatus = 'COMPLETED'
    this.overviewMerchant = 'all_merchants'

    this.getOverviewData()
  }

  downloadOExport() {
    if (this.exportFormatO === "Excel") {
      this.downloadOverviewExport()
    } else if (this.exportFormatO === "PDF") {
      this.downloadOverviewExportPDF()
    }
  }

  downloadOverviewExport() {
    // console.log(this.dataToExport, 2)
    const rangeWorksheetData = [
      ["", "Start", "End"], // Header row
      ["Current period", this.analyticsData?.currentPeriod.start, this.analyticsData?.currentPeriod.end],
      ["Previous period", this.analyticsData?.previousPeriod.start, this.analyticsData?.previousPeriod.end],
    ];
    const paymentModeXLSData = this.analyticsData?.paymentModes
    const paymentChannelsData = this.analyticsData?.channels
    const paymentsData = this.analyticsData?.payments
    const workbook = XLSX.utils.book_new();
    // Create worksheet
    const rangeWorksheet = XLSX.utils.aoa_to_sheet(rangeWorksheetData);
    const paymentsWorksheet = XLSX.utils.json_to_sheet(paymentsData);
    const paymentModeWorksheet = XLSX.utils.json_to_sheet(paymentModeXLSData);
    const paymentChannelsWorksheet = XLSX.utils.json_to_sheet(paymentChannelsData);
    XLSX.utils.book_append_sheet(workbook, rangeWorksheet, "Date Range")
    XLSX.utils.book_append_sheet(workbook, paymentModeWorksheet, 'Payment Mode');
    XLSX.utils.book_append_sheet(workbook, paymentChannelsWorksheet, 'Channels');
    XLSX.utils.book_append_sheet(workbook, paymentsWorksheet, 'Payments');
    // XLSX.utils.sheet_add_aoa(workbook, sheetA, "Sheet2", true); // Sheet2
    // var carousel = XLSX.utils.aoa_to_sheet(aoa, opts);

    // Convert the structure into columns
    const sections = Object.entries(this.analyticsData.totals); // [ [key, value], ... ]

    const worksheetData: any = [];
    const merges: any = [];

    // Build headers and content in columns
    let colIndex = 0;
    sections.forEach(([sectionKey, sectionValue]) => {
      const title = sectionKey.replace(/([a-z])([A-Z])/g, '$1 $2') // convert camelCase to "Title Case"
        .replace(/^./, s => s.toUpperCase());

      const keys = Object.keys(sectionValue as any);
      const values = Object.values(sectionValue as any);

      // Merge the title cells
      merges.push({
        s: { r: 0, c: colIndex }, // start cell (row, col)
        e: { r: 0, c: colIndex + 1 } // end cell
      });

      // Insert title
      worksheetData[0] = worksheetData[0] || [];
      worksheetData[0][colIndex] = title;

      // Insert each key-value pair
      keys.forEach((key, i) => {
        worksheetData[i + 1] = worksheetData[i + 1] || [];
        worksheetData[i + 1][colIndex] = key;
        worksheetData[i + 1][colIndex + 1] = (sectionValue as any)[key];
      });

      colIndex += 3; // move to next section (2 columns)
    });

    // Create the worksheet
    const carousel = XLSX.utils.aoa_to_sheet(worksheetData);

    // Apply merges
    carousel['!merges'] = merges;
    // 

    XLSX.utils.book_append_sheet(workbook, carousel, 'Totals');


    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
    saveAs(blob, `${this.selectedOverviewMerchantLabel?.merchantName ? (this.selectedOverviewMerchantLabel?.merchantName + '-') : ""}Analytics-${this.getDateTime_YMD_HMS()}.xlsx`);
  }

  async downloadOverviewExportPDF() {
    this.helpers.triggerPopup("#loadingSpinner");
    const doc = new jsPDF();

    // Date Range
    doc.setFontSize(18);
    doc.text("Date Range", 14, 20)
    autoTable(doc, {
      startY: 30,
      head: [['', 'Start', 'End']],
      body: [
        ["Current period", this.analyticsData?.currentPeriod.start, this.analyticsData?.currentPeriod.end],
        ["Previous period", this.analyticsData?.previousPeriod.start, this.analyticsData?.previousPeriod.end],
      ]
    });

    // Totals Table
    doc.addPage();
    doc.text('Totals Table', 14, 20);


    // Summary table
    autoTable(doc, {
      startY: 30,
      head: [['Metric', 'Current', 'Previous', '% Change']],
      body: [
        ['Highest Payment', `${this.selectedCurrency} ${Intl.NumberFormat('en-GH').format(this.analyticsData.totals.highestPayment.currentPeriod.toFixed(2))}`, `${this.selectedCurrency} ${Intl.NumberFormat('en-GH').format(this.analyticsData.totals.highestPayment.previousPeriod.toFixed(2))}`, this.analyticsData.totals.highestPayment.percentageChange + '%'],
        ['Highest Channel', `${this.selectedCurrency} ${Intl.NumberFormat('en-GH').format(this.analyticsData.totals.highestChannel.currentPeriod.toFixed(2))}`, `${this.selectedCurrency} ${Intl.NumberFormat('en-GH').format(this.analyticsData.totals.highestChannel.previousPeriod.toFixed(2))}`, this.analyticsData.totals.highestChannel.percentageChange + '%'],
        ['Total Collected', `${this.selectedCurrency} ${Intl.NumberFormat('en-GH').format(this.analyticsData.totals.totalCollected.currentPeriod.toFixed(2))}`, `${this.selectedCurrency} ${Intl.NumberFormat('en-GH').format(this.analyticsData.totals.totalCollected.previousPeriod.toFixed(2))}`, this.analyticsData.totals.totalCollected.percentageChange + '%'],
        ['Total Volume', this.analyticsData.totals.totalVolume.currentPeriod.toString(), this.analyticsData.totals.totalVolume.previousPeriod.toString(), this.analyticsData.totals.totalVolume.percentageChange + '%']
      ]
    });

    if (this.paymentsChartInstance) {
      this.paymentsChartInstance.destroy()
    }
    if (this.channelsChartInstance) {
      this.channelsChartInstance.destroy()
    }
    const currency = this.selectedCurrency

    // Payment Modes
    const paymentCanvasEl = this.paymentsChartCanvasRef.nativeElement;
    const palette = [
      '#3366cc33', '#DC391233', '#92642033', '#10961833', '#99009933',
      '#0099C633', '#DD447733', '#66AA0033', '#B82E2E33', '#31639533'
    ];
    const paletteBorders = [
      '#3366cc', '#DC3912', '#926420', '#109618', '#990099',
      '#0099C6', '#DD4477', '#66AA00', '#B82E2E', '#316395'
    ];
    const paymentsBackgroundColors = this.analyticsData.paymentModes.map((_: any, i: any) => palette[i % palette.length]);
    const paymentsBackgroundColorsBorders = this.analyticsData.paymentModes.map((_: any, i: any) => paletteBorders[i % paletteBorders.length]);


    this.paymentsChartInstance = new Chart(paymentCanvasEl.getContext('2d')!, {
      type: 'bar',
      data: {
        labels: this.analyticsData.paymentModes.map((pm: any) => pm.name),
        datasets: [{
          label: "",
          data: this.analyticsData.paymentModes.map((pm: any) => pm.value),
          backgroundColor: paymentsBackgroundColors,
          borderColor: paymentsBackgroundColorsBorders,
          borderWidth: 2,
        }]
      },
      options: {
        scales: {
          y: {
            ticks: {
              font: {
                size: 20 // 👈 Font size for x-axis labels
              }
            }
          },
          x: {
            ticks: {
              font: {
                size: 20 // 👈 Font size for x-axis labels
              }
            }
          },
        },
        indexAxis: "y",
        plugins: {
          datalabels: {
            formatter(value, context) {
              let formatted = new Intl.NumberFormat('en-GH').format(value);
              return `${currency} ${formatted}`
            },
            align: "end",
            color: '#423f3fff', // Label color
            font: {
              size: 30,
              // weight: "bold",
              style: "italic",
              family: "Satoshi"
            }
          },
        }
      }
    });

    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait for chart render

    // const chartDataURL = canvasEl.toDataURL('image/png');
    const paymentChartDataURL = this.paymentsChartInstance.toBase64Image();
    doc.addPage();
    doc.text('Payment Modes Distribution', 14, 20);
    doc.addImage(paymentChartDataURL, 'PNG', 40, 50, 130, 150);

    // Channels
    const channelsCanvasEl = this.channelsChartCanvasRef.nativeElement;
    const channelsBackgroundColors = this.analyticsData.channels.map((_: any, i: any) => palette[i % palette.length]);
    const channelsBackgroundColorsBorders = this.analyticsData.channels.map((_: any, i: any) => paletteBorders[i % paletteBorders.length]);


    this.channelsChartInstance = new Chart(channelsCanvasEl.getContext('2d')!, {
      type: 'bar',
      data: {
        labels: this.analyticsData.channels.map((pm: any) => pm.name),
        datasets: [{
          label: "",
          data: this.analyticsData.channels.map((pm: any) => pm.value),
          backgroundColor: channelsBackgroundColors,
          borderColor: channelsBackgroundColorsBorders,
          borderWidth: 2,
        }]
      },
      options: {
        scales: {
          y: {
            ticks: {
              font: {
                size: 20 // 👈 Font size for x-axis labels
              }
            }
          },
          x: {
            ticks: {
              font: {
                size: 20 // 👈 Font size for x-axis labels
              }
            }
          },
        },
        indexAxis: "y",
        plugins: {
          datalabels: {
            formatter(value, context) {
              let formatted = new Intl.NumberFormat('en-US').format(value);;
              return `${currency} ${formatted}`
            },
            align: "end",
            color: '#423f3fff', // Label color
            font: {
              size: 30,
              // weight: "bold",
              style: "italic",
              family: "Satoshi"
            }
          },
        }
      }
    });

    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait for chart render

    // const chartDataURL = canvasEl.toDataURL('image/png');
    const channelsChartDataURL = this.channelsChartInstance.toBase64Image();
    doc.addPage();
    doc.text('Channels Distribution', 14, 20);
    doc.addImage(channelsChartDataURL, 'PNG', 40, 50, 130, 150);

    // Payments table
    doc.addPage();
    doc.text('Payments Table', 14, 20);
    autoTable(doc, {
      head: [['Name', 'Merchant', `Amount ${this.selectedCurrency}`, 'Channel', 'Payment Mode']],
      body: this.analyticsData.payments.map((p: any) => [
        p.name, p.merchantName, p.amount.toFixed(2), p.mostUsedChannel, p.mostUsedPaymentMode
      ]),
      startY: 30
    });

    // saveAs(blob, `${(this.selectedMerchantLabel?.merchantName || '') + '-'}Analytics-${this.getDateTime_YMD_HMS()}.xlsx`);
    doc.save(`${this.selectedOverviewMerchantLabel?.merchantName ? (this.selectedOverviewMerchantLabel?.merchantName + '-') : ""}Analytics-${this.getDateTime_YMD_HMS()}.pdf`);

    this.helpers.closePopup("#loadingSpinner");
  }


  // ..................................................
  // ..................................................
  // Transactions Logic
  // ...................
  // Variables
  // ...................

  transactionsTable: any = {
    type: "stripped",
    columns: [
      { field: "transactionId", header: "Transaction ID", sortable: false },
      { field: "paymentName", header: "Collection", sortable: false },
      { field: "amountPaid", header: "Amount Paid", sortable: false },
      { field: "amountDue", header: "Amount Due", sortable: false },
      { field: "fundingMethod", header: "Payment Mode", sortable: false },
      { field: "accountId", header: "Account ID", sortable: false },
      { field: "accountName", header: "Account Name", sortable: false },
      { field: "narration", header: "Narration", sortable: false },
      { field: "receiptNumber", header: "Receipt No.", sortable: false },
      { field: "payerName", header: "Payer Name", sortable: false },
      { field: "status", header: "Status", sortable: false },
      { field: "segmentCode", header: "Segment Code", sortable: false },
      { field: "payerName", header: "Payer Name", sortable: false },
      { field: "transactionTime", header: "Transaction Date", sortable: false },
      { field: "valueDate", header: "Value Date", sortable: false },
      {
        field: "", header: "Action", type: "raw", data: `
        <div class="action">
          <a href="javascript:void(0);" class="dropdown-parent pointer p-link">
              <span class="u-icon">dots-v</span>
          </a>
          <div class="dropdown-child">
              <ul>
                  <li class="pointer" data-event="xTableCustomViewTransaction"><a>View</a></li>
                  <li class="pointer {($ROW['status'] === 'Completed' ||  ($ROW['enableReceiptWhenIncomplete'] == 'true' && $ROW['status'] === 'Incomplete')) ? '':'d-none'}" data-event="xTableCustomPrintTransaction"><a>Print</a></li>
                  <li class="pointer {($ROW['status'] === 'Completed' && ($ROW['fundingMethod'] === 'Cash' || $ROW['fundingMethod'] === 'Funds Transfer')) || ($ROW['status'] === 'Pending' && $ROW['fundingMethod'] ==='Cheque') ? 'text-primary-normal'  : 'd-none'}" data-event="xTableCustomReverseTransaction">Reverse</li>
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
  dateOnlyFormatter(dateTime: any){
    const dateOnly = dateTime.split("T")[0];
    // console.log(dateOnly); // "2025-07-30"
    return dateOnly
  }

  getTransactionsData() {
    this.TransactionsTableEl?.setAttribute("loading", "true")
    // this.isFetchingMerchant = true
    let urlComponent = `${this.transactionDateRange ? 'date:' + this.transactionDateRange : ''}${this.transactionsMerchant ? ';merchantNamespace:' + this.transactionsMerchant : ''}`
    let url = `${environment.ICOLLECT_API_URL}/transactions?traceId=${uuidv4()}&searchBy=${encodeURIComponent(urlComponent)}`;
    this.transactionsService
      .getTransactions(url, {
        headers: this.defaultHeader,
      }).pipe(
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Reports", "error")
          this.isFetchingMerchant = false

          return EMPTY
        })
      ).subscribe((respData: any) => {

        // const updated = people.map(person => ({
        //   ...person,
        //   amount: `GHS ${person.amount}`
        // }));
        const restructuredData = respData?.data.map((transaction: any) => ({ ...transaction, amountPaid: `${transaction.currency} ${transaction.amountPaid}`, amountDue: `${transaction.currency} ${transaction.amountDue}`, transactionTime: `${this.dateOnlyFormatter(transaction.transactionTime)}`, valueDate: `${this.dateOnlyFormatter(transaction.valueDate)}` }))
        respData.data = restructuredData
        this.transactionsTableData = { ...respData }
        // console.log(this.transa)
        this.TransactionsTableEl?.setAttribute("loading", "false")

        // Populate the table
        this.TransactionsTableEl?.setAttribute("options", JSON.stringify({ ...this.transactionsTable, rows: this.transactionsTableData.data }))
        // console.log(this.transactionsTableData)

      })

  }

  // getTransactionsReceipt(){
  //   this.transactionsService
  //     .getTransactions(`${environment.ICOLLECT_API_URL}/transaction/receipt/${this.printModal.merchantNamespace}/${this.printModal.receiptNumber}?traceId=${uuidv4()}`, {
  //       headers: this.defaultHeader,
  //     }).pipe(
  //       catchError((error) => {
  //         this.helpers.triggerToast(error?.error?.data?.uiMessage, "Reports", "error")
  //         this.isFetchingMerchant = false

  //         return EMPTY
  //       })
  //     ).subscribe((data: any) => {
  //       this.receiptData = {...data}
  //       console.log(this.receiptData)

  //     })
  // }

  async getTransactionsReceipt(): Promise<void> {

    let url = `${environment.ICOLLECT_API_URL}/transaction/receipt/${this.printModal.merchantNamespace}/${this.printModal.receiptNumber}?traceId=${uuidv4()}`

    try {
      const data = await firstValueFrom(
        this.transactionsService
          .getTransactions(url, {
            headers: this.defaultHeader,
          }).pipe(
            catchError((error) => {
              this.helpers.triggerToast(error?.error?.data?.uiMessage, "Reports", "error")
              this.isFetchingMerchant = false

              return EMPTY
            })
          )
      )
      this.receiptData = { ...data.data }
      // console.log(this.receiptData)
    } catch (error) {
      console.error('Unexpected error:', error);
    }
  }

  clearFilters() {
    // console.log(this.transactionBranch)
    this.transactionsStatus = undefined;
    this.transactionPaymentMode = undefined;
    this.transactionBranch = undefined;

    const transactionSearchBar = document.getElementById('transaction_search') as HTMLInputElement;
    transactionSearchBar.value = '';
    this.TransactionsTableEl?.setAttribute("search-options", JSON.stringify({
      searchKey: "",
      fields: [],
    }))
    this.getTransactionsData()
    // console.log(this.transactionBranch)
  }

  searchTransactionTable(event: any) {
    // console.log(event.target.value)
    this.TransactionsTableEl?.setAttribute("search-options", JSON.stringify({
      searchKey: event.target.value,
      fields: [],
    }))
  }

  filterTable(event: any) {
    this.TransactionsTableEl?.setAttribute("search-options", JSON.stringify({
      searchKey: event,
      fields: [],
    }))
  }

  filterOutTable(event: any) {
    // console.log(this.transactionsTableData.data)
    const branchFilter = this.transactionsTableData.data.filter((item: any) => item.branchName === event)
    this.TransactionsTableEl?.setAttribute("options", JSON.stringify({ ...this.transactionsTable, rows: branchFilter }))


  }

  fetchTransactions() {
    this.selectedTransactionsMerchantLabel = this.merchantLabels.data.find((namespace: any) => namespace.merchantNamespace === this.transactionsMerchant)
    if (!this.transactionsMerchant) {
      this.helpers.triggerToast("Kindly select a merchant", "Reports", "warning")
      // console.log(this.transactionsMerchant)
      return
    }
    if (!this.selectedTransactionsMerchantLabel) {
      this.helpers.triggerToast("Merchant Labels not found", "Reports", "error")
      this.isFetchingMerchant = false
      return
    }
    // console.log(this.selectedMerchantLabel.alias)

    this.hasSelectedMerchant = true
    this.reLabelTable(this.selectedTransactionsMerchantLabel)
    // this.TransactionsTableEl?.setAttribute("options", JSON.stringify(this.transactionsTable))
    this.getTransactionsData()
  }

  createTransactionReversal(payload: any) {
    let url = `${environment.ICOLLECT_API_URL}/approvals`
    this.approvalsService
      .postApprovals(url, payload, {
        headers: this.defaultHeader,
      }).pipe(
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Reversal Request", "error")
          // this.isFetchingMerchant = false
          this.reversalLoading = false
          this.helpers.closePopup("#reverseTransactions");

          return EMPTY
        })
      ).subscribe((data: any) => {
        this.helpers.triggerToast(data?.data?.uiMessage, "Reversal Request", "success")
        // this.reasonForReversal = undefined
        this.reversalLoading = false
        this.helpers.closePopup("#reverseTransactions");

        // console.log(data)
      })
  }

  viewTransaction(event: any) {
    // console.log(event)
    this.transactionModal = event.detail
    this.helpers.triggerPopup("#viewTransactions");

  }

  navigateToReceiptPage(event: any) {
    // console.log(event.detail)
    const namespace = event.detail.merchantNamespace
    const receiptNumber = event.detail.receiptNumber

    const urlTree = this.router.createUrlTree(
      ['/receipt', namespace, receiptNumber] // path parts, including dynamic param
    );

    const url = this.router.serializeUrl(urlTree);

    // If you want full domain (useful for prod)
    const fullUrl = window.location.origin + url;

    // Open in new tab
    window.open(fullUrl, '_blank');

    // this.router.navigateByUrl(`/receipt/${namespace}/${receiptNumber}`)

  }

  async printTransaction(event: any) {
    // console.log(event)
    this.helpers.triggerPopup("#loadingSpinner");

    this.printModal = event.detail
    await this.getTransactionsReceipt()
    const element = this.pdfElement.nativeElement
    element.classList.remove('d-none')
    // const pdfElement = document.getElementById("transactionsTable") as HTMLElement
    // console.log(element)

    const watermarkImage = new Image()
    watermarkImage.src = "/images/iCollect-logo.png"
    // console.log(watermarkImage)


    setTimeout(() => {
      const doc = new jsPDF()

      doc.saveGraphicsState();
      doc.setGState(doc.GState({ opacity: 0.1 }));
      doc.addImage(watermarkImage, 'PNG', 20, 60, 170, 60);
      doc.addImage(watermarkImage, 'PNG', 20, 190, 170, 60);
      doc.restoreGraphicsState();

      doc.saveGraphicsState();
      doc.setGState(doc.GState({ opacity: 0.6 }));
      const helper = this.helpers
      doc.html(element, {
        callback: function (doc) {
          doc.restoreGraphicsState();
          const blob = doc.output('blob');
          const blobUrl = URL.createObjectURL(blob);
          window.open(blobUrl);
          // doc.save("a4.pdf");
          helper.closePopup("#loadingSpinner");
          element.classList.add('d-none')
        },
        margin: 0.2,
        html2canvas: { scale: .17, backgroundColor: null, useCORS: true, },
        // width: 100,
        x: 10,
        y: 0
      })
    }, 2000)

  }

  showReverseTransaction(event: any) {
    this.reversalModal = event.detail
    this.reasonForReversal = undefined
    this.helpers.triggerPopup("#reverseTransactions");
  }

  reverseTransaction(event: any) {
    this.reversalLoading = true
    const reversalPayload = {
      traceId: uuidv4(),
      data: {
        transactionId: this.reversalModal.id,
        merchantNamespace: this.reversalModal.merchantNamespace,
        inputterReason: "",
        requestType: "TRANSACTION_REVERSAL_REQUEST"
      }
    }
    if (this.reasonForReversal) {
      // console.log(reversalPayload)
      reversalPayload.data.inputterReason = this.reasonForReversal
      this.createTransactionReversal(reversalPayload)
    } else {
      this.reversalLoading = false
      this.isReversalReasonValid = false;
    }
  }

  reLabelTable(merchantLabelsData: any) {
    // const id = this.transactionsTable.columns.find((item: any) => item.field === "id")
    // const transactionTime = this.transactionsTable.columns.find((item: any) => item.field === "transactionTime")
    // const paymentName = this.transactionsTable.columns.find((item: any) => item.field === "paymentName")
    const amountDue = this.transactionsTable.columns.find((item: any) => item.field === "amountDue")
    // const fundingMethod = this.transactionsTable.columns.find((item: any) => item.field === "fundingMethod")
    // const accountID = this.transactionsTable.columns.find((item: any) => item.field === "accountId")
    const accountName = this.transactionsTable.columns.find((item: any) => item.field === "accountName")
    // const accountNumber = this.transactionsTable.columns.find((item: any) => item.field === "accountNumber")
    // const description = this.transactionsTable.columns.find((item: any) => item.field === "description")
    // const receiptNumber = this.transactionsTable.columns.find((item: any) => item.field === "receiptNumber")
    // const payerName = this.transactionsTable.columns.find((item: any) => item.field === "payerName")
    // const status = this.transactionsTable.columns.find((item: any) => item.field === "status")


    const accountNameAlias = merchantLabelsData?.accountName?.showToTeller ? merchantLabelsData?.accountName?.alias : null
    const accountNumberAlias = merchantLabelsData?.accountNumber?.showToTeller ? merchantLabelsData?.accountNumber?.alias : null
    const amountDueAlias = merchantLabelsData?.amountDue?.showToTeller ? merchantLabelsData?.amountDue?.alias : null

    // console.log(amountDue, accountName, accountNumber)

    amountDue.header = amountDueAlias
    accountName.header = accountNameAlias
    // accountNumber.header = accountNumberAlias

    // console.log(amountDue, accountName, accountNumber)
    // console.log(this.transactionsTable,2)



    // amountPaid.header = merchantLabelsData.amountPaid.alias
    // if(merchantLabelsData.accountName?.showToTeller){
    //   accountName.header = merchantLabelsData.accountName.alias
    // }
    // if(merchantLabelsData.accountNumber.showToTeller){}
    // if(merchantLabelsData.amountDue.showToTeller){}  
    // payerName.header = merchantLabelsData.payerName.alias
  }



  // ..................................................
  // ..................................................
  // Accounts Logic
  // ...................
  // Variables
  // ...................

  accountsTableData: any;
  // accountsMerchant: any;
  selectAccountsMerchant: any;
  isFetchingAccountsMerchant: any;
  isFetchingAccountsMerchantValid: any;

  accountsPaymentDropdownOptions: any = [];
  selectedAccountsPayment: any = '';
  isFetchingAccountsPayment: any;
  isFetchingAccountsPaymentValid: any = true;
  accountsPaymentDropdownAttributes = {
    ...this.dropdownAttributes,
    'searchable': 'true',
    'placeholder': 'Select Payment',
  };
  selectedPaymentReport: any;

  disableAccountsApplyButton: boolean = true;
  hasFetchedAccountsReport: boolean = false;



  accountsTable: any = {
    type: "stripped",
    columns: [
      { field: "accountId", header: "Account ID", sortable: false, },
      { field: "paymentCode", header: "Payment Code", sortable: false },
      { field: "name", header: "Name", sortable: false },
      { field: "description", header: "Description", sortable: false },
      { field: "amountDue", header: `Amount Due ${this.selectedCurrency}`, sortable: false },
      {
        field: "totalAmountPaid", header: `Total Amount Paid ${this.selectedCurrency}`, type: 'raw', data: `
        <span class="link-like" data-event="xTableCustomViewIndividualPayments">{$ROW['totalAmountPaid']}</span>
      ` },
      { field: "lastPaymentDate", header: `Last Payment Date ${this.selectedCurrency}`, sortable: false },
      { field: "paymentStatus", header: "Payment Status", sortable: false },
      { field: "paymentMadeInPercentage", header: "Percentage paid", sortable: false },
      { field: "arrears", header: `Arrears ${this.selectedCurrency}`, sortable: false },
      // paymentMadeInPercentage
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
  getAccountsData() {
    // this.isFetchingAccountsMerchant = true
    this.hasFetchedAccountsReport = true
    this.AccountsTableEl?.setAttribute("loading", "true")


    let url = `${environment.ICOLLECT_API_URL}/accounts/${this.selectAccountsMerchant}/${this.selectedAccountsPayment}/reports?traceId=${uuidv4()}`

    this.transactionsService
      .getTransactions(url, {
        headers: this.defaultHeader,
      }).pipe(
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Accounts Reports", "error")
          this.isFetchingAccountsMerchant = false
          this.AccountsTableEl?.setAttribute("loading", "false")

          return EMPTY
        })
      ).subscribe((data: any) => {
        // const restructuredData = respData?.data.map((transaction: any) => ({ ...transaction, amountPaid: `${transaction.currency} ${transaction.amountPaid}`, amountDue: `${transaction.currency} ${transaction.amountDue}`, transactionTime: `${this.dateOnlyFormatter(transaction.transactionTime)}`, valueDate: `${this.dateOnlyFormatter(transaction.valueDate)}` }))

        let restructuredData = data.data.map((report: any) => ({ ...report, lastPaymentDate: `${this.dateOnlyFormatter(report.lastPaymentDate)}`}))
        restructuredData = restructuredData.map((report: any) => ({ 
          ...report,
          individualPayments: report.individualPayments.map((payment: any) => ({ ...payment, paymentDate: `${this.dateOnlyFormatter(payment.paymentDate)}`}))
        }))
        data.data = restructuredData
        this.accountsTableData = { ...data }

        // Populate the table
        // this.isFetchingAccountsMerchant = false
        this.AccountsTableEl?.setAttribute("options", JSON.stringify({ ...this.accountsTable, rows: (this.accountsTableData.data !== null ? this.accountsTableData.data : []) }))
        // console.log(this.transactionsTableData)
        this.AccountsTableEl?.setAttribute("loading", "false")


      })
  }

  getPayments(merchantNamespace?: string) {

    this.selectedAccountsMerchantLabel = this.merchantLabels?.data.find((namespace: any) => namespace.merchantNamespace === this.selectAccountsMerchant)


    this.isFetchingAccountsPayment = true

    let url = `${environment.ICOLLECT_API_URL}/payments?traceId=${uuidv4()}&searchBy=merchantNamespace:${this.selectAccountsMerchant}`

    this.paymentsService.getPayments(url, {
      headers: this.defaultHeader,
    }).pipe(
      catchError((error) => {
        this.helpers.triggerToast(error?.error?.data?.uiMessage, "Payments", "error")
        this.isFetchingAccountsPayment = false

        return EMPTY
      })
    ).subscribe((data: any) => {
      // const payments = 
      this.accountsPaymentDropdownOptions = data?.data?.filter((item: any) => (item.enableLookup && !item.serviceUrl)).map((item: any) => {
        return {
          label: item?.name,
          value: item?.id
        }
      })
      // console.log(data)
      this.isFetchingAccountsPayment = false

    })
  }

    formatExcelForAccounts(dataArray: any) {
    // console.log(dataArray)
    // console.log(this.selectedMerchantLabel)
    // console.log(this.transactionsMerchant)

    // First Transformation
    let newArray = dataArray.map((item: any) => {
      const newItem: any = {};
      for (const key in item) {
        let label: string;

        if (this.selectedAccountsMerchantLabel[key] && this.selectedAccountsMerchantLabel[key]?.alias) {
          label = this.selectedAccountsMerchantLabel[key].alias;

          // Append (GHS) if it's an amount key and alias doesn't already include it
          if (key.toLowerCase().includes("amount") && !label.includes(`(${this.selectedCurrency})`)) {
            label += ` (${this.selectedCurrency})`; //add currency variable
          }

        } else {
          label = this.camelToTitle(key);

          if (key.toLowerCase().includes("amount")) {
            label += ` (${this.selectedCurrency})`;
          }

        }

        newItem[label] = item[key];

      }
      return newItem;
    })
    
    return newArray;
  }


  disablePaymentSelect() {
    this.disableAccountsApplyButton = true
    this.accountsPaymentDropdownOptions = []
    this.selectedAccountsPayment = ''
    this.isFetchingAccountsPaymentValid = true

    // console.log(this.selectAccountsMerchant, 202)
    this.getPayments()
  }

  viewIndividualPayments(event: any) {
    console.log(event)
    this.selectedPaymentReport = event.detail
    this.helpers.triggerPopup("#viewIndividualPayments");

  }

  searchAccountsTable(event: any) {
    // console.log(event.target.value)
    this.AccountsTableEl?.setAttribute("search-options", JSON.stringify({
      searchKey: event.target.value,
      fields: [],
    }))
  }

  // ..................................................
  // ..................................................
  // Shared Logic
  // ...................
  // Variables
  // ...................
  selectedTab = 0;
  defaultHeader = {
  }

  loadingStates: any = {
    isCreating: false,
    isUpdating: false,
    isDeleting: false,
    isFetching: true,
  }

  // - Merchant Variables
  merchantDropdownAttributes = {
    ...this.dropdownAttributes,
    'searchable': 'true',
    'placeholder': 'Select Merchant',
  };
  isFetchingMerchant: boolean = false;
  isMerchantValid: any;

  // status dropdown variables
  statusDropdownOptions: any = [
    {
      label: "Completed",
      value: "COMPLETED"
    }
  ];
  transactionsStatusAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Status'
  };



  // ...................
  // Functions
  // ...................
  getStatuses() {
    let url = `${environment.ICOLLECT_API_URL}/statuses?traceId=${uuidv4()}`

    this.statusService.getStatuses(url, {
      headers: this.defaultHeader
    }).pipe(
      catchError((error) => {
        this.helpers.triggerToast(error?.error?.data?.uiMessage, "Status", "error")
        this.isFetchingMerchant = false

        return EMPTY
      })
    ).subscribe((data: any) => {
      this.statusDropdownOptions = data.data.map((item: any) => ({
        label: item.name,
        value: item.keyword
      }))
    })
  }

  getBranches() {

    let url = `${environment.ICOLLECT_API_URL}/branches?traceId=${uuidv4()}`

    this.branchesService
      .getBranches(url, {
        headers: this.defaultHeader,
      }).pipe(
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Reports", "error")
          this.isFetchingMerchant = false

          return EMPTY
        })
      ).subscribe((data: any) => {
        this.branchDropdownOptions = data?.data?.map((item: any) => {
          return {
            label: item?.name,
            value: item?.name
          }
        })
      })
  }

  getFundingMethods() {
    let url = `${environment.ICOLLECT_API_URL}/funding-methods?traceId=${uuidv4()}`

    this.paymentMethodsService.getPaymentMethods(url, {
      headers: this.defaultHeader,
    }).pipe(
      catchError((error) => {
        this.helpers.triggerToast(error?.error?.data?.uiMessage, "Funding Methods", "error")
        this.isFetchingMerchant = false

        return EMPTY
      })
    ).subscribe((data: any) => {
      this.paymentModeOptions = data?.data?.map((item: any) => {
        return {
          label: item?.name,
          value: item?.keyword
        }
      })
    }
    )
  }

  getPaymentMethods() {

    let url = `${environment.ICOLLECT_API_URL}/payment-methods?traceId=${uuidv4()}`
    this.paymentMethodsService
      .getPaymentMethods(url, {
        headers: this.defaultHeader,
      }).pipe(
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Reports", "error")
          this.isFetchingMerchant = false

          return EMPTY
        })
      ).subscribe((data: any) => {
        this.branchDropdownOptions = data?.data?.map((item: any) => {
          return {
            label: item?.name,
            value: item?.name
          }
        })
      })
  }

  fetchMerchants() {
    this.isFetchingMerchant = true

    let url = `${environment.ICOLLECT_API_URL}/merchants?traceId=${uuidv4()}`
    this.merchantsService
      .getMerchants(url, {
        headers: this.defaultHeader,
      }).pipe(
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Reports", "error")
          this.isFetchingMerchant = false

          return EMPTY
        })
      ).subscribe((data: any) => {

        this.merchantDropdownOptions = data?.data?.map((item: any) => {
          return {
            label: item?.name,
            value: item?.namespace
          }
        })
        data?.data?.forEach((item: any) => {
          this.merchantDropdownOptionsO.push({
            label: item?.name,
            value: item?.namespace
          });
        });

        this.isFetchingMerchant = false
      })
  }

  getMerchantLables() {
    let url = `${environment.ICOLLECT_API_URL}/merchant-labels?traceId=${uuidv4()}`
    this.merchantsService.
      getMerchantLabels(url, {
        headers: this.defaultHeader
      }
      ).pipe(
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Reports", "error")
          this.isFetchingMerchant = false

          return EMPTY
        })
      ).subscribe((data: any) => {
        this.merchantLabels = { ...data }
        // console.log(this.merchantLabels)

      })
  }

  showMeSomething(event: any) {
    // console.log(this.exportFormat)
    // console.log(event, this.selectedAccountsPayment)
    // console.log('overview: ' + this.overviewMerchant + '\ntransaction: ' + this.transactionsMerchant + '\naccounts:' + this.accountsMerchant)
  }

  selectTab(index: number): void {
    this.selectedTab = index;
  }

  getDate(event: any) {
    this.transactionDateRange = this.convertDateRange(event.detail.selectedValue)
    this.analyticsDate = this.convertDateRange(event.detail.selectedValue)
  }

  convertDateRange(input: string): string {
    const monthMap: { [key: string]: string } = {
      Jan: '01',
      Feb: '02',
      Mar: '03',
      Apr: '04',
      May: '05',
      Jun: '06',
      Jul: '07',
      Aug: '08',
      Sep: '09',
      Oct: '10',
      Nov: '11',
      Dec: '12'
    };

    const convert = (dateStr: string): string => {
      const [day, mon, year] = dateStr.split('-');
      const month = monthMap[mon];
      return `${year}-${month}-${day}`;
    };

    if (input.includes(' to ')) {
      const [startStr, endStr] = input.split(' to ').map(s => s.trim());
      return `${convert(startStr)}~${convert(endStr)}`;
    } else {
      return convert(input.trim());
    }
  }

  getDateTime_YMD_HMS() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}_${hh}-${min}-${ss}`;
  }

  removeKeyFromObjects(dataArray: any[], keyToRemove: string): any[] {
    return dataArray.map(item => {
      const newItem = { ...item };
      delete newItem[keyToRemove];
      return newItem;
    });
  }

  camelToTitle(key: string): string {
    return key
      .replace(/([a-z])([A-Z])/g, "$1 $2") // insert space before caps
      .replace(/^./, c => c.toUpperCase()); // capitalize first letter
  }

  getAlias(key: any): string {
    // console.log(this.selectedMerchantLabel)
    if (this.selectedMerchantLabel) {
      const field = this.selectedMerchantLabel[key]
      return field?.alias;
    }
    return ""
  }
  // ..................................................
  // ..................................................



}

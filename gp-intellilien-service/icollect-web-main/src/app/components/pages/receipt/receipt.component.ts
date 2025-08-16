import { Component, ElementRef, inject, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HelpersService } from '../../../services/shared/helpers.service';
import { DatePipe, Location } from '@angular/common';
import { environment } from '../../../../environment/environment';
import { v4 as uuidv4 } from 'uuid';
import { TransactionsService } from '../../../services/transactions/transactions.service';
import { catchError, EMPTY, firstValueFrom } from 'rxjs';
import { jsPDF } from 'jspdf';
import { PDFDocument } from 'pdf-lib';
import bwipjs from 'bwip-js';



@Component({
  selector: 'app-receipt',
  imports: [DatePipe],
  templateUrl: './receipt.component.html',
  styleUrl: './receipt.component.css'
})
export class ReceiptComponent {

  // private activatedRoute = inject(ActivatedRoute);
  @ViewChild('receiptPDF', { static: false }) pdfElement!: ElementRef;
  @ViewChild('barcodeImg', { static: false }) barcodeElement!: ElementRef;


  isLoading: boolean = true;
  isReceiptValid: boolean = true;
  receiptParams = {
    merchantNamespace: '',
    receiptNumber: ''
  }
  receiptData: any;
  receiptScale: number =  0.17;
  receiptBarcode: any;

  constructor(
    private helpers: HelpersService,
    private transactionsService: TransactionsService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private location: Location
  ) {}

  defaultHeader = {
    'Authorization': `Bearer eyJhbGciOiJSUzI1NiIsInR5cCIgOiAiSldUIiwia2lkIiA6ICJCVklHdFVTdUpoMWhVZElPS3NQV0xOSmVSVEx0SE9jcHZlc0xLTzYzWkhzIn0.eyJleHAiOjE3NTE1NDk2MTEsImlhdCI6MTc1MDY4NTYxMSwianRpIjoib25ydHJvOjM2N2Y4NGYxLTFjMTEtNDBjOS1hYzhmLWU1YjVlNmRkMGRmNCIsImlzcyI6Imh0dHBzOi8va2V5Y2xvYWsuZGV2LmdyZXlwYXJyb3QuaW8vcmVhbG1zL2ljb2xsZWN0LWJhbmstc3RhZmYiLCJhdWQiOiJhY2NvdW50Iiwic3ViIjoiODZlMWNlZGEtNGVmYy00NzdhLTgzODAtZjRlNmQ4MTRlMzdjIiwidHlwIjoiQmVhcmVyIiwiYXpwIjoid2ViIiwic2lkIjoiOWUwYWM0YWMtZjNmNy00NjIzLTg5MWUtYzc1YTIxMDZmNmRhIiwiYWNyIjoiMSIsImFsbG93ZWQtb3JpZ2lucyI6WyJodHRwOi8vMTcyLjE3LjAuMTo5MDgwIiwiaHR0cDovLzEyNy4wLjAuMTo4MDAwIl0sInJlYWxtX2FjY2VzcyI6eyJyb2xlcyI6WyJvZmZsaW5lX2FjY2VzcyIsImRlZmF1bHQtcm9sZXMtaWNvbGxlY3QgemFtYmlhIiwidW1hX2F1dGhvcml6YXRpb24iXX0sInJlc291cmNlX2FjY2VzcyI6eyJhY2NvdW50Ijp7InJvbGVzIjpbIm1hbmFnZS1hY2NvdW50IiwibWFuYWdlLWFjY291bnQtbGlua3MiLCJ2aWV3LXByb2ZpbGUiXX19LCJzY29wZSI6ImVtYWlsIHByb2ZpbGUgYnJhbmNoQ29kZSIsImJyYW5jaENvZGUiOiI0MTAyOSIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJuYW1lIjoiVGVsbGVyIDEiLCJwcmVmZXJyZWRfdXNlcm5hbWUiOiJ0ZWxsZXIxIiwiZ2l2ZW5fbmFtZSI6IlRlbGxlciIsImZhbWlseV9uYW1lIjoiMSIsImVtYWlsIjoibWF0ZXlAZ3JleXBhcnJvdC5pbyJ9.SlIM7KdpZr_6HzT0NFcboae5JC4fCzNPL50PY327TkGhS1fPPNUmdd5MTnCNQLNyjrLqa4dpm2F_c5Br0TVP8q32uiD2mnURCiQW76R5EP-lkZqDpvomZnkLrgqbyjKT7S7nV_x40Zg_OsHTmUd1Hg_CMw53J9V2mOnmYqHCOCXWLizbgTSGqW2vgghMY-YDE-gggIrVV6mqYhY-CRpQOY9jMYaZS8Nl5AnSthi-1jGXX6Y7nPqkuR6rYCv0otgB4Vtf7TpirxEmZLttVQMoG9Oyysaow4--uBfSy-ThRq6IdVhCAj31ftfxFdqH4K-rgkmWs1f0odHyTt2dLttzNA`
  }

  ngOnInit(){
    // Active loading screen
    this.helpers.triggerPopup("#popup")

    // Get values from the parameters
    this.activatedRoute.params.subscribe((params) => {
      this.receiptParams.merchantNamespace = params['merchantNamespace']
      this.receiptParams.receiptNumber = params['receiptNumber']
      // console.log(params['merchantNamespace']);
      // console.log(params['receiptNumber']);
    });

    console.log(`Device Type: ${this.getDeviceType()}`);
    this.triggerTransactionFetch()

    // JsBarcode("#barcode", "Hi!");

  }
  getDeviceType() {
    const userAgent = navigator.userAgent;
  if (/Mobi|Android/i.test(userAgent)) {
      return "Mobile";
    } else if (/Tablet|iPad/i.test(userAgent)) {
      return "Tablet";
    } else {
      return "Desktop";
    }
  }

  async getTransactionsReceipt(): Promise<any>{

    let url = `${environment.ICOLLECT_API_URL}/transaction/receipt/${this.receiptParams.merchantNamespace}/${this.receiptParams.receiptNumber}?traceId=${uuidv4()}`

    try {
      const data = await firstValueFrom(
        this.transactionsService
          .getTransactions(url, {
            headers: this.defaultHeader,
          }).pipe(
            catchError((error) => {
              this.helpers.triggerToast(error?.error?.data?.uiMessage, "Receipts", "error")
              // this.isFetchingMerchant = false
              this.isReceiptValid = false
              this.helpers.triggerPopup("#noReceipt")
              return EMPTY
            })
          )
      )
      this.receiptData = {...data.data};

      const canvas = document.createElement('canvas');
      
      if (this.receiptData?.barcode.length > 0){
        if (canvas) {
          // Generate barcode
          bwipjs.toCanvas(canvas, {
            bcid:        'code128',       // Barcode type
            text:        `${this.receiptData.barcode}`,  // Text to encode
            scale:       2,               // 2x scaling factor
            height:      7,              // Bar height, in millimeters
            includetext: true,            // Show human-readable text
            textxalign:  'center',        // Align text
          });
        }
  
        this.receiptBarcode = canvas?.toDataURL('image/png');
      }
      // console.log(this.receiptData)
    } catch (error) {
      // console.error('Unexpected error:', error);
    }
  }

  async triggerTransactionFetch(){
    const device = this.getDeviceType();
    await this.getTransactionsReceipt()
    if (!this.isReceiptValid) {
      // this.location.back()
      return
    }
    if (this.receiptData.enableMerchantReceipt){
      if(device === 'Desktop'){
        this.printTransactionWithExternal()
      }else{

      }
    } else {
      if(device === 'Desktop'){
        this.printTransactionInternalOnly()
      } else {
        this.PrintMobileInternalOnly()   
      }
    }
  }

  async printTransactionWithExternal(event?: any){
    // console.log(1,'true')

    const cloneLocation = this.location
    // console.log(event)
    // this.helpers.triggerPopup("#loadingSpinner");
  
    // this.printModal = event.detail
    

    const element = this.pdfElement.nativeElement
    // element.classList.remove('d-none')
    // const pdfElement = document.getElementById("transactionsTable") as HTMLElement
    // console.log(element)
  
    const watermarkImage = new Image()
    // watermarkImage.src = "/images/iCollect-logo.png"
    watermarkImage.src = this.receiptData?.receiptWatermarkUrl
    // console.log(watermarkImage)

    setTimeout(async () => {
      // Step 1: Load external PDF
      // const externalPdfUrl = 'path/to/external.pdf';
      let externalPdfBytes: string | ArrayBuffer;

      try {
        externalPdfBytes = await fetch(this.receiptData.merchantReceiptUrl).then(res => res.arrayBuffer());
      } catch (error) {
        console.log("Failed to fetch external pdf", error)
      }

      // Step 2: Create jsPDF receipt
      const doc = new jsPDF();
      doc.saveGraphicsState();
      doc.setGState(doc.GState({ opacity: 0.1 }));
       try {
        doc.addImage(watermarkImage, 'PNG', 80, 60, 50, 50);
        doc.addImage(watermarkImage, 'PNG', 80, 200, 50, 50);
      } catch (e) {
        console.error("Skipping watermark due to PNG error", e);
      }
      doc.restoreGraphicsState();

      doc.saveGraphicsState();
      doc.setGState(doc.GState({ opacity: 0.6 }));

      const helper = this

      doc.html(element, {
        callback: async function (jspdfInstance) {
          jspdfInstance.restoreGraphicsState();

          // Step 3: Get jsPDF output as Uint8Array
          const receiptPdfBytes = jspdfInstance.output('arraybuffer');

          // Step 4: Combine with pdf-lib
          const finalPdfDoc = await PDFDocument.create();

          // Load both PDFs
          // const externalPdf = await PDFDocument?.load(externalPdfBytes);
          const receiptPdf = await PDFDocument.load(receiptPdfBytes);

          // Copy pages from both
          const receiptPages = await finalPdfDoc.copyPages(receiptPdf, receiptPdf.getPageIndices());
          receiptPages.forEach(p => finalPdfDoc.addPage(p));

          let externalPages: any[] = []

          try {

            // const res = await fetch(this.receiptData.merchantReceiptUrl);
            // const arrayBuffer = await res.arrayBuffer();

            // Try to load PDF
            const externalPdf = await PDFDocument.load(externalPdfBytes);
            externalPages = await finalPdfDoc.copyPages(externalPdf, externalPdf.getPageIndices());
          } catch (err) {
            console.error("Skipping external PDF, failed to parse:", err);
            externalPages = []; // just skip if broken
          }

          // Add pages if any
          externalPages.forEach(page => {
            finalPdfDoc.addPage(page);
          });
          
          // const externalPages = await finalPdfDoc.copyPages(externalPdf, externalPdf.getPageIndices());
          // externalPages.forEach(p => finalPdfDoc.addPage(p));


          // Step 5: Export final PDF
          // const finalBase64 = await finalPdfDoc.saveAsBase64({ dataUri: true });
          const finalPdfBytes = await finalPdfDoc.save();
          const blob = new Blob([finalPdfBytes], { type: 'application/pdf' });

          const blobUrl = URL.createObjectURL(blob);
          window.open(blobUrl); // Or: saveAs(blob, 'combined-receipt.pdf');
          // window.open(finalBase64); // Or: saveAs(blob, 'combined-receipt.pdf');


          window.close();
        },
        margin: 0.2,
        html2canvas: { scale: helper.receiptScale, backgroundColor: null, useCORS: true },
        x: 10,
        y: 0,
      });
    }, 1500);

  }


  async printTransactionInternalOnly(event?: any){
    const cloneLocation = this.location
    // console.log(event)
    // this.helpers.triggerPopup("#loadingSpinner");
  
    // this.printModal = event.detail
    

    const element = this.pdfElement.nativeElement
    // element.classList.remove('d-none')
    // const pdfElement = document.getElementById("transactionsTable") as HTMLElement
    // console.log(element)
  
    const watermarkImage = new Image()
    // watermarkImage.src = "/images/iCollect-logo.png"
    watermarkImage.src = this.receiptData.receiptWatermarkUrl

    // console.log(watermarkImage)

    
  
    setTimeout(()=>{
      const doc = new jsPDF()
  
      doc.saveGraphicsState();
      doc.setGState(doc.GState({opacity: 0.1}));

      try {
        doc.addImage(watermarkImage, 'PNG', 80, 60, 50, 50);
        doc.addImage(watermarkImage, 'PNG', 80, 200, 50, 50);
      } catch (e) {
        console.error("Skipping watermark due to PNG error", e);
      }

      doc.restoreGraphicsState();
  
      doc.saveGraphicsState();
      doc.setGState(doc.GState({opacity: 0.6}));
      const helper = this
      doc.html(element, {
        callback: function(doc) {
          doc.restoreGraphicsState();
          const blob = doc.output('dataurlnewwindow', {filename: 'iCollect - Receipt'});
          // const blobUrl = URL.createObjectURL(blob);
          // window.open(blobUrl);
          window.close()
          // cloneLocation.back();
          // doc.save("a4.pdf");
          // helper.closePopup("#loadingSpinner");
          // element.classList.add('d-none')
        },
        margin: [0,2],
        html2canvas:  { scale: helper.receiptScale, backgroundColor: null, useCORS: true,},
        // width: 100,
        x: 10,
        y: 0
      })
    },2000)
  
  }

  async PrintMobileInternalOnly(){
    const cloneLocation = this.location
    // console.log(event)
    // this.helpers.triggerPopup("#loadingSpinner");
  
    // this.printModal = event.detail
    

    const element = this.pdfElement.nativeElement
    // element.classList.remove('d-none')
    // const pdfElement = document.getElementById("transactionsTable") as HTMLElement
    // console.log(element)
  
    const watermarkImage = new Image()
    // watermarkImage.src = "/images/iCollect-logo.png"
    watermarkImage.src = this.receiptData.receiptWatermarkUrl

    // console.log(watermarkImage)

    
  
    setTimeout(()=>{
      const doc = new jsPDF()
  
      doc.saveGraphicsState();
      doc.setGState(doc.GState({opacity: 0.1}));
      try {
        doc.addImage(watermarkImage, 'PNG', 80, 60, 50, 50);
        doc.addImage(watermarkImage, 'PNG', 80, 200, 50, 50);
      } catch (e) {
        console.error("Skipping watermark due to PNG error", e);
      }
      doc.restoreGraphicsState();
  
      doc.saveGraphicsState();
      doc.setGState(doc.GState({opacity: 0.6}));
      const helper = this
      doc.html(element, {
        callback: function(doc) {
          doc.restoreGraphicsState();
          // const blob = doc.output('dataurlnewwindow', {filename: 'iCollect - Receipt'});
          doc.save('iCollect - Receipt')
          // const blobUrl = URL.createObjectURL(blob);
          // window.open(blobUrl);
          window.close()
          // cloneLocation.back();
          // doc.save("a4.pdf");
          // helper.closePopup("#loadingSpinner");
          // element.classList.add('d-none')
        },
        margin: 0.2,
        html2canvas:  { scale: helper.receiptScale, backgroundColor: null, useCORS: true,},
        // width: 100,
        x: 10,
        y: 0
      })
    },2000)
  }

}

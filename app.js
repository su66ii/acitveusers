(()=>{
      'use strict';
      const STORAGE_KEY='subscriber-register-v1';
      const NAME_KEY='subscriber-register-name-v1';
      const types=['تفعيل نقد - FTTH','تفعيل نقد - Wi-Fi','واصل دين','تفعيل دين'];
      const paymentTypes=['دفع كاش','دفع الاكتروني'];
      const subscriptionStatuses=['فعال','غير فعال'];
      const rowsEl=document.getElementById('subscriberRows');
      const emptyEl=document.getElementById('emptyState');
      const startDelete=document.getElementById('deleteStartBtn');
      const pageSizeSelect=document.getElementById('pageSize');
      let subscribers=load();
      let preparedShareFile=null;
      let pageSize=Number(pageSizeSelect.value)||8;
      let currentPage=0;
      let printingAllRows=false;
      let pageBeforePrint=0;
      let titleBeforePrint=document.title;
      let countdownTimer=null;
      let toastTimer=null;
      function todayISO(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`}
      function load(){try{const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');return Array.isArray(value)?value.filter(x=>x&&typeof x==='object').map(x=>{const oldDate=String(x.date||'');const date=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(oldDate)?oldDate:/^\d{4}-\d{2}-\d{2}$/.test(oldDate)?`${oldDate}T00:00`:todayISO();const oldType=(x.type==='Wireless'||x.type==='تفعيل نقد - Wireless')?types[1]:x.type==='وصل دين'?'واصل دين':x.type==='واصل دين'?types[2]:x.type==='تفعيل دين'?'تفعيل دين':x.type==='FTTH'?types[0]:x.type;return{name:String(x.name||''),date,type:types.includes(oldType)?oldType:types[0],paymentType:paymentTypes.includes(x.paymentType)?x.paymentType:paymentTypes[0],subscriptionStatus:x.subscriptionStatus==='غير فعال'?'غير فعال':'فعال'}}):[]}catch{return []}}
      function resetPreparedFile(){preparedShareFile=null;document.getElementById('prepareFileBtn').hidden=false;document.getElementById('printFileBtn').hidden=true;document.getElementById('shareBtn').hidden=true}
      function save(){resetPreparedFile();try{localStorage.setItem(STORAGE_KEY,JSON.stringify(subscribers))}catch{showToast('تعذر الحفظ في هذا المتصفح')}}
      function showToast(message){const toast=document.getElementById('toast');toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2300)}
      function formatDate(value){const [date,time='00:00']=value.split('T');const [rawHour,minute='00']=time.split(':');const h=Number(rawHour);const hour=String((h%12)||12).padStart(2,'0');return `${date}  -  ${hour}:${minute} ${h>=12?'PM':'AM'}`}
      function formatTicketDate(value){const date=String(value||'').split('T')[0];const match=date.match(/^(\d{4})-(\d{2})-(\d{2})$/);return match?`${match[3]}-${match[2]}-${match[1]}`:'__________'}
      function formatTicketExpiryDate(value){const date=String(value||'').split('T')[0];const match=date.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!match)return'__________';const expiry=new Date(Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3])+30));return`${String(expiry.getUTCDate()).padStart(2,'0')}-${String(expiry.getUTCMonth()+1).padStart(2,'0')}-${expiry.getUTCFullYear()}`}
      function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))}
      function formatReportDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
      function getPdfFileName(){return `${formatReportDate()}.pdf`}
      function icon(name){return name==='calendar'?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg>'}
      function render(){const pageCount=Math.max(1,Math.ceil(subscribers.length/pageSize));currentPage=Math.min(currentPage,pageCount-1);const firstIndex=printingAllRows?0:currentPage*pageSize;const visibleSubscribers=printingAllRows?subscribers:subscribers.slice(firstIndex,firstIndex+pageSize);rowsEl.replaceChildren();emptyEl.hidden=subscribers.length>0;visibleSubscribers.forEach((person,visibleIndex)=>{const index=firstIndex+visibleIndex;const tr=document.createElement('tr');
        const num=document.createElement('td');num.className='number';num.textContent=String(index+1).padStart(2,'0');tr.append(num);
        const nameCell=document.createElement('td');const name=document.createElement('input');name.className='name-input';name.type='text';name.autocomplete='off';name.placeholder='اكتب الاسم الثلاثي';name.setAttribute('aria-label',`اسم المشترك ${index+1}`);name.value=person.name;name.addEventListener('input',()=>{subscribers[index].name=name.value;save()});nameCell.append(name);tr.append(nameCell);
        const dateCell=document.createElement('td');const pill=document.createElement('span');pill.className='date-pill';pill.innerHTML=icon('calendar');const date=document.createElement('span');date.textContent=formatDate(person.date);pill.append(date);dateCell.append(pill);tr.append(dateCell);
        const paymentCell=document.createElement('td');paymentCell.append(createPaymentControl(person,index));tr.append(paymentCell);
        const typeCell=document.createElement('td');const select=document.createElement('select');select.className='type-select';select.setAttribute('aria-label',`نوع اشتراك المشترك ${index+1}`);types.forEach(t=>{const option=document.createElement('option');option.value=t;option.textContent=t;select.append(option)});select.value=person.type;select.addEventListener('change',()=>{subscribers[index].type=select.value;save();updateSummary();paymentCell.replaceChildren(createPaymentControl(person,index));tr.querySelector('.row-print')?.toggleAttribute('hidden',isDebtSubscriptionType(select.value))});typeCell.append(select);tr.append(typeCell);const statusCell=document.createElement('td');const statusSelect=document.createElement('select');statusSelect.className='status-select';statusSelect.setAttribute('aria-label','حالة اشتراك المشترك '+(index+1));subscriptionStatuses.forEach(status=>{const option=document.createElement('option');option.value=status;option.textContent=status;statusSelect.append(option)});statusSelect.value=person.subscriptionStatus||'فعال';statusSelect.classList.toggle('is-inactive',statusSelect.value==='غير فعال');statusSelect.addEventListener('change',()=>{subscribers[index].subscriptionStatus=statusSelect.value;statusSelect.classList.toggle('is-inactive',statusSelect.value==='غير فعال');save()});statusCell.append(statusSelect);tr.append(statusCell);
        const action=document.createElement('td');action.className='row-action';const print=document.createElement('button');print.type='button';print.className='row-print';print.hidden=isDebtSubscriptionType(person.type);print.title='طباعة نموذج الحسابات';print.setAttribute('aria-label',`طباعة نموذج الحسابات للمشترك ${index+1}`);print.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5h-2"/><path d="M6 14h12v8H6z"/></svg>';print.addEventListener('click',()=>printAccountsTicket(index));const remove=document.createElement('button');remove.type='button';remove.className='row-delete';remove.title='حذف هذا المشترك';remove.setAttribute('aria-label',`حذف المشترك ${index+1}`);remove.innerHTML=icon('trash');remove.addEventListener('click',()=>openDeleteConfirmation(index));const moveUp=document.createElement('button');moveUp.type='button';moveUp.className='row-move-up';moveUp.title='نقل الصف خطوة للأعلى';moveUp.setAttribute('aria-label','نقل المشترك '+(index+1)+' خطوة للأعلى');moveUp.disabled=index===0;moveUp.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>';moveUp.addEventListener('click',()=>moveSubscriberUp(index));action.append(moveUp,print,remove);tr.append(action);rowsEl.append(tr)
      });document.getElementById('pageRange').textContent=subscribers.length?`عرض ${firstIndex+1}-${Math.min(firstIndex+visibleSubscribers.length,subscribers.length)} من ${subscribers.length}`:'لا توجد سجلات';document.getElementById('pageCount').textContent=`${currentPage+1} / ${pageCount}`;document.getElementById('prevPage').disabled=currentPage===0;document.getElementById('nextPage').disabled=currentPage>=pageCount-1;updateSummary()}
      function moveSubscriberUp(index){if(index<=0||index>=subscribers.length)return;[subscribers[index-1],subscribers[index]]=[subscribers[index],subscribers[index-1]];save();render();showToast('تم نقل المشترك خطوة للأعلى')}
      function activateAllSubscribers(){const inactive=subscribers.filter(person=>person.subscriptionStatus==='غير فعال');if(!inactive.length){showToast('جميع الاشتراكات فعالة بالفعل');return}subscribers.forEach(person=>{if(person.subscriptionStatus==='غير فعال')person.subscriptionStatus='فعال'});save();render();showToast('تم تفعيل '+inactive.length.toLocaleString('en-US')+' اشتراك')}
      function isDebtSubscriptionType(type){return type==='واصل دين'||type==='تفعيل دين'}
      function createPaymentControl(person,index){if(person.type==='تفعيل دين'){const placeholder=document.createElement('span');placeholder.className='payment-na';placeholder.setAttribute('role','img');placeholder.setAttribute('aria-label',`لا يوجد نوع دفع لتفعيل دين للمشترك ${index+1}`);return placeholder}const paymentSelect=document.createElement('select');paymentSelect.className='payment-select';paymentSelect.setAttribute('aria-label',`نوع دفع المشترك ${index+1}`);paymentTypes.forEach(t=>{const option=document.createElement('option');option.value=t;option.textContent=t;paymentSelect.append(option)});paymentSelect.value=person.paymentType||paymentTypes[0];paymentSelect.addEventListener('change',()=>{subscribers[index].paymentType=paymentSelect.value;save()});return paymentSelect}
      function updateSummary(){document.getElementById('totalCount').textContent=subscribers.length.toLocaleString('en-US');document.getElementById('ftthCount').textContent=subscribers.filter(x=>x.type==='تفعيل نقد - FTTH').length.toLocaleString('en-US');document.getElementById('wirelessCount').textContent=subscribers.filter(x=>x.type===types[1]).length.toLocaleString('en-US');document.getElementById('connectedDebtCount').textContent=subscribers.filter(x=>x.type==='واصل دين').length.toLocaleString('en-US');document.getElementById('activationDebtCount').textContent=subscribers.filter(x=>x.type==='تفعيل دين').length.toLocaleString('en-US')}
      function addSubscriber(){cancelDelete();subscribers.push({name:'',date:todayISO(),type:types[0],paymentType:paymentTypes[0],subscriptionStatus:'فعال'});currentPage=Math.floor((subscribers.length-1)/pageSize);save();render();const inputs=rowsEl.querySelectorAll('.name-input');inputs[inputs.length-1]?.focus();showToast('تمت إضافة مشترك جديد')}
      function sortByMostCommonType(){if(!subscribers.length){showToast('لا توجد سجلات لترتيبها');return}const counts=new Map();subscribers.forEach(person=>counts.set(person.type,(counts.get(person.type)||0)+1));subscribers=subscribers.map((person,index)=>({person,index,count:counts.get(person.type)||0})).sort((a,b)=>b.count-a.count||a.index-b.index).map(entry=>entry.person);currentPage=0;save();render();showToast('تم ترتيب السجلات من نوع الاشتراك الأكثر عدداً')}
      const deleteModal=document.getElementById('deleteModal');
      const deleteInput=document.getElementById('deleteCodeInput');
      let currentDeleteCode='';
      let currentDeleteIndex=null;
      function cancelDelete(){if(countdownTimer){clearInterval(countdownTimer);countdownTimer=null}startDelete.className='btn btn-danger';startDelete.innerHTML=`${icon('trash')}<span>حذف الجدول</span>`;startDelete.onclick=startCountdown}
      function openDeleteConfirmation(rowIndex=null){currentDeleteIndex=Number.isInteger(rowIndex)?rowIndex:null;currentDeleteCode=String(Math.floor(100+Math.random()*900));document.getElementById('deleteChallenge').textContent=currentDeleteCode;document.getElementById('deleteModalTitle').textContent=currentDeleteIndex===null?'تأكيد حذف السجل':'تأكيد حذف المشترك';document.getElementById('deleteModalDescription').textContent=currentDeleteIndex===null?'أدخل الأرقام الثلاثة الظاهرة أدناه لتأكيد حذف جميع المشتركين نهائياً.':'أدخل الأرقام الثلاثة الظاهرة أدناه لتأكيد حذف هذا المشترك.';document.getElementById('deleteConfirm').textContent=currentDeleteIndex===null?'حذف السجل':'حذف الصف';deleteInput.value='';document.getElementById('deleteConfirm').disabled=true;deleteModal.hidden=false;deleteInput.focus();startDelete.innerHTML=`${icon('trash')}<span>حذف الجدول</span>`;startDelete.onclick=()=>openDeleteConfirmation()}
      function closeDeleteConfirmation(){deleteModal.hidden=true;currentDeleteCode='';currentDeleteIndex=null;deleteInput.value='';document.getElementById('deleteModalTitle').textContent='تأكيد حذف السجل';document.getElementById('deleteModalDescription').textContent='أدخل الأرقام الثلاثة الظاهرة أدناه لتأكيد حذف جميع المشتركين نهائياً.';document.getElementById('deleteConfirm').textContent='حذف السجل'}
      function deleteOne(){if(!Number.isInteger(currentDeleteIndex))return;subscribers.splice(currentDeleteIndex,1);save();closeDeleteConfirmation();render();showToast('تم حذف المشترك')}
      function startCountdown(){if(subscribers.length===0){showToast('الجدول فارغ بالفعل');return}let seconds=15;startDelete.disabled=true;startDelete.className='btn btn-quiet';startDelete.innerHTML=`<span>يمكن الحذف بعد ${seconds} ثانية</span>`;countdownTimer=setInterval(()=>{seconds--;if(seconds>0){startDelete.innerHTML=`<span>يمكن الحذف بعد ${seconds} ثانية</span>`;return}clearInterval(countdownTimer);countdownTimer=null;startDelete.disabled=false;startDelete.className='btn btn-danger';startDelete.innerHTML=`${icon('trash')}<span>حذف الجدول</span>`;startDelete.onclick=openDeleteConfirmation},1000)}
      function deleteAll(){subscribers=[];save();render();closeDeleteConfirmation();cancelDelete();showToast('تم حذف جميع بيانات الجدول')}
      function buildPdfPage(pageRows,startIndex,liveName){
        const root=document.createElement('div');root.id=`pdf-export-stage-${startIndex}`;root.dir='rtl';root.className='pdf-export-page';
        root.style.cssText='position:fixed;left:0;top:0;z-index:-1;width:794px;height:1123px;overflow:hidden;padding:54px;background:#fff;color:#12233d;box-sizing:border-box;direction:rtl;font-family:"IBM Plex Sans Arabic","IBM Plex Sans",Arial,sans-serif;letter-spacing:0;opacity:0;pointer-events:none';
        const header=document.createElement('div');header.dir='ltr';header.style.cssText='width:100%;height:116px;display:flex;align-items:flex-start;justify-content:space-between;gap:28px;border-bottom:1px solid #d9dfe7;padding:0 0 18px;box-sizing:border-box;direction:ltr';
        const identity=document.createElement('div');identity.dir='rtl';identity.style.cssText='width:330px;display:flex;flex-direction:column;align-items:stretch;gap:10px;text-align:right';
        const makeMetaRow=(labelText,value)=>{const row=document.createElement('div');row.dir='rtl';row.style.cssText='display:grid;grid-template-columns:70px minmax(0,1fr);align-items:center;gap:12px;direction:rtl;font-size:14px;line-height:1.4;color:#111';const label=document.createElement('span');label.textContent=labelText;label.style.cssText='color:#718198;text-align:right;white-space:nowrap';value.style.cssText='min-width:0;margin:0;padding:0;border:0;background:transparent;color:#000;font-size:16px;font-weight:700;text-align:right;overflow-wrap:anywhere';row.append(label,value);return row};
        const name=document.createElement('strong');name.textContent=liveName||'—';const nameRow=makeMetaRow('الاسم:',name);name.style.fontSize='18px';name.style.fontWeight='800';name.style.color='#000';
        const date=document.createElement('time');date.dir='ltr';date.textContent=formatReportDate();date.style.direction='ltr';date.style.unicodeBidi='embed';date.style.fontVariantNumeric='lining-nums';const dateRow=makeMetaRow('التاريخ:',date);date.style.textAlign='right';identity.append(nameRow,dateRow);
        const titleBlock=document.createElement('div');titleBlock.dir='rtl';titleBlock.style.cssText='display:flex;flex-direction:column;align-items:flex-start;gap:5px;padding-top:4px;text-align:right';
        const eyebrow=document.createElement('span');eyebrow.textContent='إدارة الاشتراكات';eyebrow.style.cssText='font-size:26px;color:#000;font-weight:700';
        const title=document.createElement('strong');title.textContent='سجل التفعيلات';title.style.cssText='font-size:14px;line-height:1.4;color:#111';titleBlock.append(eyebrow,title);header.append(identity,titleBlock);root.append(header);
        const section=document.createElement('h2');section.dir='rtl';section.textContent='قائمة المشتركين';section.style.cssText='margin:20px 0 12px;font-size:18px;line-height:1.5;font-weight:700;color:#12233d;text-align:right';root.append(section);
        const table=document.createElement('table');table.dir='rtl';table.style.cssText='width:100%;min-width:0;table-layout:fixed;border-collapse:collapse;margin:0 auto;color:#111;font-size:14px;line-height:1.5';
        const colgroup=document.createElement('colgroup');['6%','24%','24%','13%','17%','16%'].forEach(width=>{const col=document.createElement('col');col.style.width=width;colgroup.append(col)});table.append(colgroup);
        const thead=document.createElement('thead');const headerRow=document.createElement('tr');['#','اسم المشترك الثلاثي','التاريخ و الوقت','نوع الدفع','نوع الاشتراك','حالة الاشتراك'].forEach(label=>{const th=document.createElement('th');th.textContent=label;th.style.cssText='padding:10px 9px;border-top:1px solid #9eacc0;border-bottom:1px solid #9eacc0;background:#e9eef7;color:#203858;text-align:right;font-size:12px;font-weight:700;box-sizing:border-box';headerRow.append(th)});thead.append(headerRow);table.append(thead);
        const tbody=document.createElement('tbody');pageRows.forEach((person,index)=>{const row=document.createElement('tr');row.style.animation='none';row.style.opacity='1';if(index%2===1)row.style.background='#f1f5fb';const values=[String(startIndex+index+1).padStart(2,'0'),person.name,formatDate(person.date),person.type==='تفعيل دين'?'':person.paymentType||paymentTypes[0],person.type,person.subscriptionStatus||'فعال'];values.forEach((value,columnIndex)=>{const td=document.createElement('td');const noPayment=columnIndex===3&&person.type==='تفعيل دين';if(noPayment){const line=document.createElement('span');line.className='pdf-payment-na';line.setAttribute('role','img');line.setAttribute('aria-label','لا يوجد نوع دفع');td.append(line)}else{td.textContent=value}td.style.cssText='padding:9px 9px;border-bottom:1px solid #c2ccda;vertical-align:middle;color:#12233d;overflow-wrap:anywhere;text-align:right;font-family:"IBM Plex Sans Arabic","IBM Plex Sans",Arial,sans-serif;font-size:12px;line-height:1.45;box-sizing:border-box';if(columnIndex===1){td.style.color='#000';td.style.fontWeight='600';td.style.fontFamily='"IBM Plex Sans Arabic","IBM Plex Sans",Arial,sans-serif';td.style.fontSynthesis='none'}if(columnIndex===0){td.dir='ltr';td.style.direction='ltr';td.style.unicodeBidi='embed';td.style.fontVariantNumeric='lining-nums'}if(columnIndex===2){td.dir='ltr';td.style.direction='ltr';td.style.unicodeBidi='embed';td.style.whiteSpace='nowrap';td.style.fontVariantNumeric='lining-nums'}row.append(td)});tbody.append(row)});table.append(tbody);root.append(table);
        const footer=document.createElement('div');footer.className='pdf-page-footer';footer.style.cssText='position:absolute;bottom:27px;left:54px;right:54px;display:flex;justify-content:space-between;padding-top:9px;border-top:1px solid #d4dce7;color:#65748b;font-size:11px';const label=document.createElement('span');label.textContent='سجل التفعيلات';const page=document.createElement('span');page.dir='ltr';page.textContent=`${startIndex+1} - ${startIndex+pageRows.length}`;footer.append(label,page);root.append(footer);return root
      }
      function paginatePdfRows(rows,rowHeights,maxHeight){
        if(!rows.length)return[];
        const availableHeight=Math.max(1,maxHeight);const pages=[];let pageStart=0;let usedHeight=0;
        for(let index=0;index<rows.length;index++){
          const rowHeight=Math.max(1,rowHeights[index]||0);
          if(index>pageStart&&usedHeight+rowHeight>availableHeight){pages.push({startIndex:pageStart,rows:rows.slice(pageStart,index)});pageStart=index;usedHeight=0}
          usedHeight+=rowHeight
        }
        pages.push({startIndex:pageStart,rows:rows.slice(pageStart)});return pages
      }
      function measurePdfPages(liveName){
        const measureRoot=buildPdfPage(subscribers,0,liveName);document.body.append(measureRoot);
        try{
          const measuredRows=Array.from(measureRoot.querySelector('tbody')?.rows||[]);const footer=measureRoot.querySelector('.pdf-page-footer');
          if(!measuredRows.length)return[];
          const firstRowTop=measuredRows[0].getBoundingClientRect().top;const footerTop=footer?.getBoundingClientRect().top??(1123-27);const rowHeights=measuredRows.map(row=>row.getBoundingClientRect().height);
          return paginatePdfRows(subscribers,rowHeights,footerTop-5-firstRowTop)
        }finally{measureRoot.remove()}
      }
      async function createPdf(){
        if(!window.html2canvas||!window.jspdf?.jsPDF)throw new Error('pdf-libraries-unavailable');
        const liveName=document.getElementById('accountName').value.trim();const {jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'mm',format:'a4',orientation:'portrait',compress:true});
        if(document.fonts?.load)await document.fonts.load('14px "IBM Plex Sans Arabic"');if(document.fonts?.ready)await document.fonts.ready;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const pageGroups=measurePdfPages(liveName);
        if(!pageGroups.length)pageGroups=[{startIndex:0,rows:[]}];
        for(let page=0;page<pageGroups.length;page++){
          const group=pageGroups[page];const root=buildPdfPage(group.rows,group.startIndex,liveName);document.body.append(root);
          try{await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));const canvas=await window.html2canvas(root,{scale:4,width:794,height:1123,windowWidth:794,windowHeight:1123,scrollX:0,scrollY:0,useCORS:true,backgroundColor:'#fff',logging:false,onclone:clonedDocument=>{const clonedRoot=clonedDocument.getElementById(root.id);if(clonedRoot){clonedRoot.style.opacity='1';clonedRoot.style.pointerEvents='auto';clonedRoot.querySelectorAll('tbody tr').forEach(row=>{row.style.animation='none';row.style.opacity='1'})}}});if(page>0)pdf.addPage();pdf.addImage(canvas.toDataURL('image/png'),'PNG',0,0,210,297)}finally{root.remove()}
        }
        return {pdf,blob:pdf.output('blob'),liveName,fileName:getPdfFileName(liveName)}
      }
      function setShareLoading(isLoading){const overlay=document.getElementById('shareLoading');const button=document.getElementById('prepareFileBtn');overlay.hidden=!isLoading;button.disabled=isLoading;button.classList.toggle('is-loading',isLoading);button.setAttribute('aria-busy',String(isLoading))}
      async function savePdf(){updatePrintHeader();try{if(document.fonts?.load)await Promise.all([document.fonts.load('400 13.5px "IBM Plex Sans Arabic"'),document.fonts.load('600 13.5px "IBM Plex Sans Arabic"'),document.fonts.load('800 18px "IBM Plex Sans Arabic"')]);if(document.fonts?.ready)await document.fonts.ready}catch{}window.print()}
      async function prepareFile(){
        if(!subscribers.length){showToast('أضف مشتركاً واحداً على الأقل قبل تجهيز الملف');return}
        const button=document.getElementById('prepareFileBtn');if(button.disabled)return;
        setShareLoading(true);
        try{
          const {blob,fileName}=await createPdf();preparedShareFile=new File([blob],fileName,{type:'application/pdf'});
          button.hidden=true;document.getElementById('printFileBtn').hidden=false;document.getElementById('shareBtn').hidden=false;
          showToast('تم تجهيز الملف للطباعة أو المشاركة')
        }catch(error){console.error(error);showToast('تعذر تجهيز PDF؛ تحقق من اتصال الإنترنت ثم أعد المحاولة')}
        finally{setShareLoading(false)}
      }
      function sharePreparedFile(){
        const file=preparedShareFile;if(!file){showToast('جهز الملف أولاً');return}
        if(typeof navigator.share!=='function'||(navigator.canShare&&!navigator.canShare({files:[file]}))){showToast('هذا المتصفح لا يدعم مشاركة الملفات من قائمة النظام');return}
        try{Promise.resolve(navigator.share({files:[file]})).then(()=>showToast('تم فتح قائمة المشاركة')).catch(error=>{if(error?.name==='AbortError')showToast('تم إلغاء المشاركة');else{console.warn('System sharing was not opened.',error);showToast('تعذر فتح قائمة المشاركة؛ أعد المحاولة')}})}catch(error){console.warn('System sharing was not opened.',error);showToast('تعذر فتح قائمة المشاركة؛ أعد المحاولة')}
      }
      function printPreparedFile(){
        const file=preparedShareFile;if(!file){showToast('جهز الملف أولاً');return}
        const url=URL.createObjectURL(file);const printWindow=window.open(url,'_blank');
        if(!printWindow){URL.revokeObjectURL(url);showToast('اسمح بفتح نافذة الملف للطباعة ثم أعد المحاولة');return}
        let printStarted=false;const startPrint=()=>{if(printStarted||printWindow.closed)return;printStarted=true;try{printWindow.focus();printWindow.print()}catch{showToast('تم فتح ملف PDF؛ استخدم زر الطباعة في عارض الملف')}};
        printWindow.addEventListener('load',startPrint,{once:true});setTimeout(startPrint,1200);setTimeout(()=>URL.revokeObjectURL(url),60000)
      }
      function printAccountsTicket(index){
        const person=subscribers[index];if(!person)return;
        const printWindow=window.open('','_blank');if(!printWindow){showToast('اسمح بفتح نافذة الطباعة ثم أعد المحاولة');return}
        const subscriberName=escapeHtml(person.name.trim()||'________________________');
        const activationDate=escapeHtml(formatTicketDate(person.date));
        const expiryDate=escapeHtml(formatTicketExpiryDate(person.date));
        const payment=escapeHtml(person.type==='تفعيل دين'?'-----':person.paymentType||paymentTypes[0]);const subscriptionStatus=escapeHtml(person.subscriptionStatus||'فعال');
        const printHtml=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>قسم الحسابات</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet"><style>
          *{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:"IBM Plex Sans Arabic",Arial,sans-serif;color:#111}body{direction:rtl}.ticket{width:100%;height:100%;border:1pt solid #111;padding:10pt 14pt;display:flex;flex-direction:column;direction:rtl}.ticket h1{margin:0 0 10pt;font-size:20pt;line-height:1.3;font-weight:700}.details{display:grid;gap:8pt}.details p,.contact p{margin:0;font-size:12pt;line-height:1.45}.details strong{font-weight:400}.payment-status{display:flex;align-items:center;justify-content:flex-start;gap:22pt}.contact{margin-top:32pt;display:flex;align-items:end;justify-content:flex-start;gap:14pt;flex-wrap:wrap}.contact p{font-size:10.5pt;line-height:1.5}.contact bdi{white-space:nowrap}@media screen{body{background:#eef1f5;padding:18px}.ticket{width:7.27in;height:2.89in;margin:0 auto;background:#fff;box-shadow:0 8px 26px #0002}}@media print{@page{size:8.27in 3.89in;margin:0.5in!important}html,body{width:100%;height:100%;padding:0;margin:0}body{position:relative}.ticket{position:static;width:100%;height:100%;margin:0;border:1pt solid #111;box-shadow:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
          </style></head><body><main class="ticket"><h1>قسم الحسابات</h1><section class="details"><p>اسم المشترك: <strong>${subscriberName}</strong></p><p>تاريخ التفعيل: <bdi dir="ltr">${activationDate}</bdi></p><p>تاريخ الانتهاء: <bdi dir="ltr">${expiryDate}</bdi></p><div class="payment-status"><p>نوع الدفع: ${payment}</p><p>حالة الاشتراك: ${subscriptionStatus}</p></div></section><footer class="contact"><p>للتواصل: <bdi dir="ltr">07769999851 – 07769999852</bdi></p><p>العنوان: جلولاء شارع العام مجاور سوبر ماركت جكلية</p></footer></main></body></html>`;
        let printStarted=false;const startPrint=async()=>{if(printStarted||printWindow.closed)return;printStarted=true;try{const fontsReady=printWindow.document.fonts?.ready||Promise.resolve();await Promise.race([fontsReady,new Promise(resolve=>setTimeout(resolve,1500))]);if(printWindow.closed)return;printWindow.focus();printWindow.print()}catch{showToast('تعذر فتح نافذة الطباعة لهذا النموذج')}};
        printWindow.addEventListener('load',startPrint,{once:true});printWindow.document.open();printWindow.document.write(printHtml);printWindow.document.close();setTimeout(startPrint,900);printWindow.addEventListener('afterprint',()=>printWindow.close(),{once:true})
      }
      function buildPrintPages(){
        const pages=document.getElementById('printPages');pages.replaceChildren();const liveName=document.getElementById('accountName').value.trim();const pageGroups=measurePdfPages(liveName);
        for(const group of pageGroups){const sheet=buildPdfPage(group.rows,group.startIndex,liveName);sheet.removeAttribute('id');sheet.classList.add('print-sheet');sheet.style.opacity='1';pages.append(sheet)}
        pages.hidden=false
      }
      deleteInput.addEventListener('input',()=>{deleteInput.value=deleteInput.value.replace(/\D/g,'').slice(0,3);document.getElementById('deleteConfirm').disabled=deleteInput.value!==currentDeleteCode});
      document.getElementById('deleteCancel').addEventListener('click',closeDeleteConfirmation);
      document.getElementById('deleteConfirm').addEventListener('click',()=>{if(deleteInput.value!==currentDeleteCode)return;if(currentDeleteIndex===null)deleteAll();else deleteOne()});
      document.getElementById('prevPage').addEventListener('click',()=>{if(currentPage>0){currentPage--;render()}});
      document.getElementById('nextPage').addEventListener('click',()=>{if((currentPage+1)*pageSize<subscribers.length){currentPage++;render()}});
      pageSizeSelect.addEventListener('change',()=>{pageSize=Number(pageSizeSelect.value)||8;currentPage=0;render()});
      document.getElementById('addBtn').addEventListener('click',addSubscriber);
      document.getElementById('sortBtn').addEventListener('click',sortByMostCommonType);
      document.getElementById('activateAllBtn').addEventListener('click',activateAllSubscribers);
      document.getElementById('prepareFileBtn').addEventListener('click',prepareFile);
      document.getElementById('printFileBtn').addEventListener('click',printPreparedFile);
      document.getElementById('shareBtn').addEventListener('click',sharePreparedFile);
      window.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='p'){event.preventDefault();savePdf()}});
      const accountNameInput=document.getElementById('accountName');
      function updatePrintHeader(){const value=accountNameInput.value.trim()||'—';document.getElementById('printAccountName').textContent=value;document.getElementById('printReportDate').textContent=formatReportDate();document.getElementById('reportDateValue').textContent=formatReportDate()}
      try{const savedName=localStorage.getItem(NAME_KEY)||'';accountNameInput.value=!savedName||savedName==='مصطفى'?'مصطفى عبدالرحمن':savedName;if(accountNameInput.value!==savedName)localStorage.setItem(NAME_KEY,accountNameInput.value)}catch{accountNameInput.value='مصطفى عبدالرحمن'}
      accountNameInput.addEventListener('input',()=>{resetPreparedFile();updatePrintHeader();try{localStorage.setItem(NAME_KEY,accountNameInput.value.trim())}catch{showToast('تعذر حفظ الاسم في هذا المتصفح')}});
      updatePrintHeader();
      if(document.fonts?.load)document.fonts.load('600 13.5px "IBM Plex Sans Arabic"').catch(()=>{});
      window.addEventListener('beforeprint',()=>{pageBeforePrint=currentPage;titleBeforePrint=document.title;document.title=getPdfFileName().replace(/\.pdf$/i,'');printingAllRows=false;updatePrintHeader();buildPrintPages()});
      window.addEventListener('afterprint',()=>{const printPages=document.getElementById('printPages');printPages.hidden=true;printPages.replaceChildren();currentPage=pageBeforePrint;document.title=titleBeforePrint;render()});
      startDelete.onclick=startCountdown;
      render();
    })();












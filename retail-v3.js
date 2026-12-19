/* Raysis V3 retail foundation UI. Requires authenticated Supabase client and retail schema migration. */
(function(){
'use strict';
const $r=id=>document.getElementById(id);
const escR=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cashR=v=>'K'+(Number(v)||0).toLocaleString('en-ZM',{minimumFractionDigits:2,maximumFractionDigits:2});
let products=[],devices=[],stocks=[],movements=[],suppliers=[],purchases=[],transfers=[],retailSales=[],repairs=[],returns=[],handsetTransfers=[],retailLoaded=false;
function retailBranch(){return window.session?.branch==='All'?'Mansa':(window.session?.branch||'Mansa')}
function retailIsCeo(){return window.session?.role==='ceo'}
function ensureRetailUI(){
 const nav=$r('nav'),main=document.querySelector('#app main');
 if(!nav||!main||$r('retail'))return;
 const b=document.createElement('button');b.dataset.page='retail';b.textContent='Retail & Phones';b.onclick=()=>showRetailPage();nav.appendChild(b);
 const s=document.createElement('section');s.id='retail';s.className='page';
 s.innerHTML=`
 <h1>Retail & Electronics</h1><p class="sub">Phone-by-phone tracking and branch accessory stock.</p>
 <div class="note">Foundation module: catalogue, handset registry and accessory quantities. Retail transactions, purchases, transfers and warranty workflows are the next build stages.</div>
 <div class="grid">
  <div class="stat"><div class="label">Phone records</div><div class="num" id="retailPhoneCount">0</div></div>
  <div class="stat"><div class="label">Phones in stock</div><div class="num" id="retailInStock">0</div></div>
  <div class="stat"><div class="label">Accessory SKUs</div><div class="num" id="retailSkuCount">0</div></div>
  <div class="stat"><div class="label">Low stock lines</div><div class="num" id="retailLowCount">0</div></div>
 </div>
 <div class="panel"><div class="panel-head"><h2>Phone catalogue</h2><button id="retailAddProductBtn">Add catalogue model</button></div>
 <div class="formgrid" id="retailProductForm" style="display:none">
  <div class="field"><label>Product type</label><select id="rpType"><option value="phone">Phone</option><option value="accessory">Accessory</option><option value="electronics">Electronics</option><option value="other">Other</option></select></div>
  <div class="field"><label>Brand</label><input id="rpBrand" placeholder="e.g. Samsung"></div><div class="field"><label>Model / product</label><input id="rpModel" placeholder="e.g. Galaxy A15"></div>
  <div class="field"><label>Variant</label><input id="rpVariant" placeholder="e.g. Dual SIM"></div><div class="field"><label>RAM</label><input id="rpRam" placeholder="e.g. 4GB"></div><div class="field"><label>Storage</label><input id="rpStorage" placeholder="e.g. 128GB"></div>
  <div class="field"><label>Colour</label><input id="rpColour"></div><div class="field"><label>Category</label><input id="rpCategory" placeholder="Smartphone / charger"></div><div class="field"><label>SKU (optional)</label><input id="rpSku"></div>
  <div class="actions span3"><button id="retailSaveProduct">Save catalogue item</button><button class="secondary" id="retailCancelProduct">Cancel</button></div>
 </div><div class="tablewrap" id="retailProductsTable"></div></div>
 <div class="panel"><div class="panel-head"><h2>Individual handset register</h2><button id="retailAddDeviceBtn">Receive phone</button></div>
 <div class="formgrid" id="retailDeviceForm" style="display:none">
  <div class="field"><label>Catalogue model</label><select id="rdProduct"></select></div><div class="field"><label>Inventory code</label><input id="rdCode" placeholder="e.g. RYS-M-PH-0001"></div><div class="field"><label>Branch</label><select id="rdBranch"><option>Mansa</option><option>Chinsali</option></select></div>
  <div class="field"><label>IMEI 1</label><input id="rdImei1" inputmode="numeric"></div><div class="field"><label>IMEI 2 (if dual SIM)</label><input id="rdImei2" inputmode="numeric"></div><div class="field"><label>Manufacturer serial number</label><input id="rdSerial"></div>
  <div class="field"><label>Purchase cost (K)</label><input id="rdCost" type="number" min="0" step=".01" value="0"></div><div class="field"><label>Selling price (K)</label><input id="rdPrice" type="number" min="0" step=".01" value="0"></div><div class="field"><label>Supplier</label><input id="rdSupplier"></div>
  <div class="field span3"><label>Notes</label><input id="rdNotes"></div><div class="actions span3"><button id="retailSaveDevice">Save handset record</button><button class="secondary" id="retailCancelDevice">Cancel</button></div>
 </div><div class="tablewrap" id="retailDevicesTable"></div></div>
 <div class="panel"><div class="panel-head"><h2>Accessory stock</h2><button id="retailAddStockBtn">Set up stock line</button></div>
 <div class="formgrid" id="retailStockForm" style="display:none">
  <div class="field"><label>Accessory product</label><select id="rsProduct"></select></div><div class="field"><label>Branch</label><select id="rsBranch"><option>Mansa</option><option>Chinsali</option></select></div><div class="field"><label>Opening quantity</label><input id="rsQty" type="number" min="0" step="1" value="0"></div>
  <div class="field"><label>Reorder level</label><input id="rsReorder" type="number" min="0" step="1" value="2"></div><div class="field"><label>Unit cost (K)</label><input id="rsCost" type="number" min="0" step=".01" value="0"></div><div class="field"><label>Selling price (K)</label><input id="rsPrice" type="number" min="0" step=".01" value="0"></div>
  <div class="actions span3"><button id="retailSaveStock">Save stock line</button><button class="secondary" id="retailCancelStock">Cancel</button></div>
 </div><div class="tablewrap" id="retailStocksTable"></div></div><div class="panel"><div class="panel-head"><h2>Suppliers</h2><button id="retailAddSupplierBtn">Add supplier</button></div>
 <div class="formgrid" id="retailSupplierForm" style="display:none">
 <div class="field"><label>Supplier name</label><input id="rSupName"></div><div class="field"><label>Contact person</label><input id="rSupContact"></div><div class="field"><label>Phone</label><input id="rSupPhone"></div><div class="field"><label>Email</label><input id="rSupEmail"></div><div class="field"><label>Address</label><input id="rSupAddress"></div><div class="field"><label>TPIN / tax number</label><input id="rSupTax"></div><div class="field span3"><label>Notes</label><input id="rSupNotes"></div>
 <div class="actions span3"><button id="retailSaveSupplier">Save supplier</button><button class="secondary" id="retailCancelSupplier">Cancel</button></div></div>
 <div class="tablewrap" id="retailSuppliersTable"></div></div>
 <div class="panel"><div class="panel-head"><h2>Record accessory purchase</h2><button id="retailPurchaseFormToggle">New purchase</button></div>
 <div class="formgrid" id="retailPurchaseForm" style="display:none">
 <div class="field"><label>Supplier</label><select id="rPurSupplier"></select></div><div class="field"><label>Receiving branch</label><select id="rPurBranch"><option>Mansa</option><option>Chinsali</option></select></div><div class="field"><label>Supplier invoice / reference</label><input id="rPurReference"></div>
 <div class="field span3"><label>Purchase line items</label><div id="rPurLines"></div><button type="button" class="secondary" id="rPurAddLine">Add another product</button><div id="rPurTotal" class="note">Purchase total: K0.00</div></div>
 <div class="field span3"><label>Notes</label><input id="rPurNotes"></div><div class="actions span3"><button id="retailSavePurchase">Save purchase and receive stock</button><button class="secondary" id="retailCancelPurchase">Cancel</button></div></div>
 <div class="tablewrap" id="retailPurchasesTable"></div></div>
 <div class="panel"><div class="panel-head"><h2>Receive serialized handsets</h2><button id="retailHandsetPurchaseToggle">New handset purchase</button></div>
 <div class="formgrid" id="retailHandsetPurchaseForm" style="display:none">
 <div class="field"><label>Supplier</label><select id="rHpSupplier"></select></div><div class="field"><label>Receiving branch</label><select id="rHpBranch"><option>Mansa</option><option>Chinsali</option></select></div><div class="field"><label>Supplier invoice / reference</label><input id="rHpReference"></div>
 <div class="field span3"><label>Handsets (one row per physical phone)</label><div id="rHpLines"></div><button type="button" class="secondary" id="rHpAddLine">Add handset</button><div id="rHpTotal" class="note">Total handset cost: K0.00</div></div>
 <div class="field span3"><label>Notes</label><input id="rHpNotes"></div><div class="actions span3"><button id="retailSaveHandsetPurchase">Save handset purchase</button><button class="secondary" id="retailCancelHandsetPurchase">Cancel</button></div></div></div>
 <div class="panel"><div class="panel-head"><h2>Retail sales</h2><button id="retailSaleToggle">New retail sale</button></div>
 <div class="formgrid" id="retailSaleForm" style="display:none">
 <div class="field"><label>Customer name</label><input id="rSaleCustomer"></div><div class="field"><label>Customer phone</label><input id="rSalePhone"></div><div class="field"><label>Branch</label><select id="rSaleBranch"><option>Mansa</option><option>Chinsali</option></select></div>
 <div class="field span3"><label>Sale items</label><div id="rSaleLines"></div><button type="button" class="secondary" id="rSaleAddLine">Add item</button><div id="rSaleTotal" class="note">Total: K0.00</div></div>
 <div class="field"><label>Amount paid now (K)</label><input id="rSalePaid" type="number" min="0" step=".01" value="0"></div><div class="field"><label>Payment method</label><select id="rSaleMethod"><option>Cash</option><option>Bank Transfer</option><option>Mobile Money</option><option>Airtel Money</option><option>Card</option></select></div><div class="field"><label>Payment reference</label><input id="rSaleReference"></div><div class="field span3"><label>Notes</label><input id="rSaleNotes"></div><div class="actions span3"><button id="retailSaveSale">Save retail sale</button><button class="secondary" id="retailCancelSale">Cancel</button></div></div>
 <div class="tablewrap" id="retailSalesTable"></div></div>
 <div class="panel"><div class="panel-head"><h2>Handset branch transfers</h2><button id="retailHandsetTransferToggle">Transfer handset</button></div>
 <div class="formgrid" id="retailHandsetTransferForm" style="display:none"><div class="field"><label>In-stock handset</label><select id="rHtDevice"></select></div><div class="field"><label>Destination branch</label><select id="rHtDestination"><option>Chinsali</option><option>Mansa</option></select></div><div class="field"><label>Reference</label><input id="rHtReference"></div><div class="field span3"><label>Notes</label><input id="rHtNotes"></div><div class="actions span3"><button id="retailSaveHandsetTransfer">Dispatch handset</button><button class="secondary" id="retailCancelHandsetTransfer">Cancel</button></div></div>
 <div class="tablewrap" id="retailHandsetTransfersTable"></div></div>
 <div class="panel"><div class="panel-head"><h2>Retail returns</h2><button id="retailReturnToggle">Record return</button></div>
 <div class="formgrid" id="retailReturnForm" style="display:none"><div class="field"><label>Retail sale</label><select id="rReturnSale"></select></div><div class="field"><label>Item type</label><select id="rReturnType"><option value="handset">Handset</option><option value="accessory">Accessory</option></select></div><div class="field"><label>Sold item</label><select id="rReturnItem"></select></div><div class="field"><label>Quantity</label><input id="rReturnQty" type="number" min="1" step="1" value="1"></div><div class="field"><label>Disposition</label><select id="rReturnDisposition"><option value="restock">Return to stock</option><option value="inspection">Hold for inspection</option></select></div><div class="field span3"><label>Reason</label><input id="rReturnReason"></div><div class="actions span3"><button id="retailSaveReturn">Save return</button><button class="secondary" id="retailCancelReturn">Cancel</button></div></div>
 <div class="tablewrap" id="retailReturnsTable"></div></div>
 <div class="panel"><div class="panel-head"><h2>Warranty and repairs</h2><button id="retailRepairToggle">Receive repair</button></div>
 <div class="formgrid" id="retailRepairForm" style="display:none"><div class="field"><label>Handset</label><select id="rRepairDevice"></select></div><div class="field"><label>Customer name</label><input id="rRepairCustomer"></div><div class="field"><label>Customer phone</label><input id="rRepairPhone"></div><div class="field span3"><label>Reported fault</label><input id="rRepairIssue"></div><div class="actions span3"><button id="retailSaveRepair">Save repair job</button><button class="secondary" id="retailCancelRepair">Cancel</button></div></div>
 <div class="tablewrap" id="retailRepairsTable"></div></div>
 <div class="panel"><div class="panel-head"><h2>Branch stock transfers</h2><button id="retailTransferFormToggle">New transfer</button></div>
 <div class="formgrid" id="retailTransferForm" style="display:none">
 <div class="field"><label>Product</label><select id="rTrProduct"></select></div><div class="field"><label>Quantity</label><input id="rTrQty" type="number" min="1" step="1" value="1"></div><div class="field"><label>Source branch</label><select id="rTrSource"><option>Mansa</option><option>Chinsali</option></select></div><div class="field"><label>Destination branch</label><select id="rTrDestination"><option>Chinsali</option><option>Mansa</option></select></div><div class="field"><label>Dispatch reference</label><input id="rTrReference"></div><div class="field"><label>Notes</label><input id="rTrNotes"></div><div class="actions span3"><button id="retailSaveTransfer">Dispatch transfer</button><button class="secondary" id="retailCancelTransfer">Cancel</button></div></div>
 <div class="tablewrap" id="retailTransfersTable"></div></div>
 <div class="panel"><div class="panel-head"><h2>Recent stock movements</h2><button class="secondary" id="retailRefreshMovements">Refresh</button></div><div class="tablewrap" id="retailMovementsTable"></div></div>`;
 main.appendChild(s);
 if(!retailIsCeo()){$r('retailAddProductBtn').style.display='none';}
 $r('retailAddProductBtn').onclick=()=>toggleR('retailProductForm');
 $r('retailAddDeviceBtn').onclick=()=>{fillRSelects();toggleR('retailDeviceForm')};
 $r('retailAddStockBtn').onclick=()=>{fillRSelects();toggleR('retailStockForm')};
 ['retailCancelProduct','retailCancelDevice','retailCancelStock'].forEach(id=>$r(id).onclick=()=>toggleR(id.replace('Cancel','Form').replace('retail','retail')));
 $r('retailCancelProduct').onclick=()=>toggleR('retailProductForm',false);
 $r('retailCancelDevice').onclick=()=>toggleR('retailDeviceForm',false);
 $r('retailCancelStock').onclick=()=>toggleR('retailStockForm',false);
 $r('retailSaveProduct').onclick=saveRProduct;$r('retailSaveDevice').onclick=saveRDevice;$r('retailSaveStock').onclick=saveRStock;$r('retailRefreshMovements').onclick=loadRetail;
 $r('retailAddSupplierBtn').onclick=()=>toggleR('retailSupplierForm');$r('retailSaveSupplier').onclick=saveRetailSupplier;$r('retailCancelSupplier').onclick=()=>toggleR('retailSupplierForm',false);
 $r('retailPurchaseFormToggle').onclick=()=>{fillRetailPurchaseSelects();toggleR('retailPurchaseForm')};
 $r('retailHandsetPurchaseToggle').onclick=()=>{fillRetailHandsetPurchaseSelects();toggleR('retailHandsetPurchaseForm')};
 $r('retailCancelHandsetPurchase').onclick=()=>toggleR('retailHandsetPurchaseForm',false);
 $r('rHpAddLine').onclick=()=>addRetailHandsetLine();
 $r('retailSaveHandsetPurchase').onclick=saveRetailHandsetPurchase;
 $r('retailTransferFormToggle').onclick=()=>{fillRetailTransferSelects();toggleR('retailTransferForm')};
 $r('retailCancelTransfer').onclick=()=>toggleR('retailTransferForm',false);
 $r('retailSaveTransfer').onclick=saveRetailTransfer;
 $r('retailSaleToggle').onclick=()=>{fillRetailSaleSelects();toggleR('retailSaleForm')};$r('retailCancelSale').onclick=()=>toggleR('retailSaleForm',false);$r('rSaleAddLine').onclick=()=>addRetailSaleLine();$r('retailSaveSale').onclick=saveRetailSale;
 $r('retailRepairToggle').onclick=()=>{fillRetailRepairSelects();toggleR('retailRepairForm')};$r('retailCancelRepair').onclick=()=>toggleR('retailRepairForm',false);$r('retailSaveRepair').onclick=saveRetailRepair;
 $r('retailReturnToggle').onclick=()=>{fillRetailReturnSelects();toggleR('retailReturnForm')};$r('retailCancelReturn').onclick=()=>toggleR('retailReturnForm',false);$r('retailSaveReturn').onclick=saveRetailReturn;
 $r('retailHandsetTransferToggle').onclick=()=>{fillRetailHandsetTransferSelects();toggleR('retailHandsetTransferForm')};$r('retailCancelHandsetTransfer').onclick=()=>toggleR('retailHandsetTransferForm',false);$r('retailSaveHandsetTransfer').onclick=saveRetailHandsetTransfer;$r('rReturnSale').onchange=fillRetailReturnItems;$r('rReturnType').onchange=fillRetailReturnItems;
 $r('rPurAddLine').onclick=()=>addRetailPurchaseLine();$r('retailSavePurchase').onclick=saveRetailPurchase;$r('retailCancelPurchase').onclick=()=>toggleR('retailPurchaseForm',false);
 if(!retailIsCeo()){$r('retailAddSupplierBtn').style.display='none';$r('retailSupplierForm').style.display='none';}
}
function toggleR(id,on){const e=$r(id);if(e)e.style.display=(on===undefined?(e.style.display==='none'?'grid':'none'):(on?'grid':'none'))}
function showRetailPage(){ensureRetailUI();document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));$r('retail').classList.add('active');document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page==='retail'));loadRetail()}
async function loadRetail(){
 if(!window.supabaseClient||!window.session){$r('retailProductsTable').innerHTML='<p class="empty">Sign in to load retail data.</p>';return}
 ['rdBranch','rsBranch'].forEach(id=>{$r(id).disabled=!retailIsCeo();if(!retailIsCeo())$r(id).value=retailBranch();});
 try{
  const [p,d,s,m,sup,pur,tr,rs,rp,rr,ht]=await Promise.all([
   supabaseClient.from('retail_products').select('*').eq('active',true).order('brand').order('model'),
   supabaseClient.from('retail_devices').select('*').order('id',{ascending:false}),
   supabaseClient.from('retail_accessory_stock').select('*,retail_products(brand,model,sku,product_type)').order('branch_name'),
   supabaseClient.from('retail_stock_movements').select('*').order('id',{ascending:false}).limit(50),
   supabaseClient.from('retail_suppliers').select('*').eq('active',true).order('supplier_name'),
   supabaseClient.from('retail_purchases').select('*').order('id',{ascending:false}).limit(50),
   supabaseClient.from('retail_transfers').select('*').order('id',{ascending:false}).limit(50),
   supabaseClient.from('sales').select('*').like('receipt_number','RYR-%').order('id',{ascending:false}).limit(50),
   supabaseClient.from('retail_device_repairs').select('*').order('id',{ascending:false}).limit(100),
   supabaseClient.from('retail_returns').select('*').order('id',{ascending:false}).limit(100),
   supabaseClient.from('retail_handset_transfers').select('*').order('id',{ascending:false}).limit(100)
  ]);
  for(const x of [p,d,s,m,sup,pur,tr,rs,rp,rr,ht])if(x.error)throw x.error;
  products=p.data||[];devices=d.data||[];stocks=s.data||[];movements=m.data||[];suppliers=sup.data||[];purchases=pur.data||[];transfers=tr.data||[];retailSales=rs.data||[];repairs=rp.data||[];returns=rr.data||[];handsetTransfers=ht.data||[];retailLoaded=true;renderRetail();
 }catch(e){console.error(e);$r('retailProductsTable').innerHTML='<p class="note">Retail database is not ready yet. Apply the staging migration in supabase/migrations before using this module. '+escR(e.message)+'</p>'}
}
function fillRSelects(){
 const phones=products.filter(p=>p.product_type==='phone'),goods=products.filter(p=>p.product_type!=='phone');
 $r('rdProduct').innerHTML=phones.map(p=>'<option value="'+p.id+'">'+escR(p.brand+' '+p.model+' '+(p.storage||''))+'</option>').join('');
 $r('rsProduct').innerHTML=goods.map(p=>'<option value="'+p.id+'">'+escR(p.brand+' '+p.model)+'</option>').join('');
}
function fillRetailPurchaseSelects(){
 $r('rPurSupplier').innerHTML=suppliers.map(s=>'<option value="'+s.id+'">'+escR(s.supplier_name)+'</option>').join('');
 if(!retailIsCeo())$r('rPurBranch').value=retailBranch();$r('rPurBranch').disabled=!retailIsCeo();
 if(!$r('rPurLines').children.length)addRetailPurchaseLine();
}
function addRetailPurchaseLine(){
 const host=$r('rPurLines');const row=document.createElement('div');row.className='formgrid';row.style.marginBottom='8px';
 const opts=products.filter(p=>p.product_type!=='phone').map(p=>'<option value="'+p.id+'">'+escR(p.brand+' '+p.model)+'</option>').join('');
 row.innerHTML='<div class="field"><label>Product</label><select class="rPurLineProduct">'+opts+'</select></div><div class="field"><label>Quantity</label><input class="rPurLineQty" type="number" min="1" step="1" value="1"></div><div class="field"><label>Unit cost (K)</label><input class="rPurLineCost" type="number" min="0" step=".01" value="0"></div><div class="actions"><button type="button" class="secondary rPurRemoveLine">Remove line</button></div>';
 row.querySelectorAll('input,select').forEach(el=>el.addEventListener('input',updateRetailPurchaseTotal));
 row.querySelector('.rPurRemoveLine').onclick=()=>{if(host.children.length===1){alert('A purchase must contain at least one item.');return}row.remove();updateRetailPurchaseTotal()};
 host.appendChild(row);updateRetailPurchaseTotal();
}
function updateRetailPurchaseTotal(){
 const total=[...$r('rPurLines').children].reduce((sum,row)=>sum+(Number(row.querySelector('.rPurLineQty').value)||0)*(Number(row.querySelector('.rPurLineCost').value)||0),0);
 $r('rPurTotal').textContent='Purchase total: '+cashR(total);
}
function fillRetailHandsetPurchaseSelects(){
 $r('rHpSupplier').innerHTML=suppliers.map(s=>'<option value="'+s.id+'">'+escR(s.supplier_name)+'</option>').join('');
 if(!retailIsCeo())$r('rHpBranch').value=retailBranch();$r('rHpBranch').disabled=!retailIsCeo();
 if(!$r('rHpLines').children.length)addRetailHandsetLine();
}
function addRetailHandsetLine(){
 const host=$r('rHpLines'),row=document.createElement('div');row.className='formgrid';row.style.marginBottom='10px';
 const opts=products.filter(p=>p.product_type==='phone').map(p=>'<option value="'+p.id+'">'+escR(p.brand+' '+p.model+' '+[p.ram,p.storage,p.colour].filter(Boolean).join(' / '))+'</option>').join('');
 row.innerHTML='<div class="field"><label>Phone model</label><select class="rHpProduct">'+opts+'</select></div><div class="field"><label>IMEI 1</label><input class="rHpImei1" inputmode="numeric"></div><div class="field"><label>IMEI 2</label><input class="rHpImei2" inputmode="numeric"></div><div class="field"><label>Manufacturer serial (if no IMEI)</label><input class="rHpSerial"></div><div class="field"><label>Purchase cost (K)</label><input class="rHpCost" type="number" min="0" step=".01" value="0"></div><div class="field"><label>Selling price (K)</label><input class="rHpPrice" type="number" min="0" step=".01" value="0"></div><div class="actions"><button type="button" class="secondary rHpRemove">Remove handset</button></div>';
 row.querySelectorAll('input,select').forEach(el=>el.addEventListener('input',updateRetailHandsetTotal));
 row.querySelector('.rHpRemove').onclick=()=>{if(host.children.length===1){alert('A purchase needs at least one handset.');return}row.remove();updateRetailHandsetTotal()};
 host.appendChild(row);updateRetailHandsetTotal();
}
function updateRetailHandsetTotal(){
 const total=[...$r('rHpLines').children].reduce((sum,row)=>sum+(Number(row.querySelector('.rHpCost').value)||0),0);
 $r('rHpTotal').textContent='Total handset cost: '+cashR(total);
}
async function saveRetailHandsetPurchase(){
 const supplierId=Number($r('rHpSupplier').value),branch=$r('rHpBranch').value;
 if(!supplierId){alert('Select a supplier.');return}
 if(!retailIsCeo()&&branch!==retailBranch()){alert('You can only receive purchases for your branch.');return}
 const devices=[...$r('rHpLines').children].map(row=>({product_id:Number(row.querySelector('.rHpProduct').value),imei1:row.querySelector('.rHpImei1').value.trim(),imei2:row.querySelector('.rHpImei2').value.trim(),manufacturer_serial:row.querySelector('.rHpSerial').value.trim(),purchase_cost:Number(row.querySelector('.rHpCost').value),selling_price:Number(row.querySelector('.rHpPrice').value)}));
 if(!devices.length||devices.some(d=>!d.product_id||(!d.imei1&&!d.manufacturer_serial)||!Number.isFinite(d.purchase_cost)||d.purchase_cost<0||!Number.isFinite(d.selling_price)||d.selling_price<0)){alert('Every handset needs a phone model, IMEI 1 or serial number, and valid costs/prices.');return}
 if(!confirm('Receive '+devices.length+' individual handset(s) into '+branch+'? Each handset will have its own inventory record.'))return;
 const {data,error}=await supabaseClient.rpc('raysis_receive_retail_handset_purchase',{p_supplier_id:supplierId,p_branch_name:branch,p_supplier_reference:$r('rHpReference').value.trim()||null,p_notes:$r('rHpNotes').value.trim()||null,p_devices:devices});
 if(error){alert('Handset purchase was not recorded: '+error.message);return}
 $r('rHpLines').innerHTML='';$r('rHpReference').value='';$r('rHpNotes').value='';toggleR('retailHandsetPurchaseForm',false);await loadRetail();alert('Handset purchase '+data+' recorded. Each phone has its own inventory ID.');
}
function fillRetailTransferSelects(){
 $r('rTrProduct').innerHTML=products.filter(p=>p.product_type!=='phone').map(p=>'<option value="'+p.id+'">'+escR(p.brand+' '+p.model)+'</option>').join('');
 if(!retailIsCeo()){$r('rTrSource').value=retailBranch();$r('rTrSource').disabled=true}else{$r('rTrSource').disabled=false}
}
async function saveRetailTransfer(){
 const productId=Number($r('rTrProduct').value),quantity=Number($r('rTrQty').value),source=$r('rTrSource').value,destination=$r('rTrDestination').value;
 if(!productId||!Number.isInteger(quantity)||quantity<=0||source===destination){alert('Select a product, positive whole quantity and two different branches.');return}
 if(!retailIsCeo()&&source!==retailBranch()){alert('You can only dispatch stock from your own branch.');return}
 if(!confirm('Dispatch '+quantity+' unit(s) from '+source+' to '+destination+'? The stock will be deducted from the source until received.'))return;
 const {data,error}=await supabaseClient.rpc('raysis_dispatch_retail_transfer',{p_product_id:productId,p_quantity:quantity,p_source_branch:source,p_destination_branch:destination,p_reference:$r('rTrReference').value.trim()||null,p_notes:$r('rTrNotes').value.trim()||null});
 if(error){alert('Transfer was not dispatched: '+error.message);return}
 toggleR('retailTransferForm',false);await loadRetail();alert('Transfer dispatched. Destination branch must confirm receipt. Reference ID: '+data);
}
async function receiveRetailTransfer(id){
 if(!confirm('Confirm that the physical stock for this transfer has arrived at your branch?'))return;
 const {error}=await supabaseClient.rpc('raysis_receive_retail_transfer',{p_transfer_id:Number(id)});
 if(error){alert('Transfer receipt failed: '+error.message);return}
 await loadRetail();alert('Transfer received and destination stock updated.');
}
function fillRetailSaleSelects(){
 if(!retailIsCeo())$r('rSaleBranch').value=retailBranch();$r('rSaleBranch').disabled=!retailIsCeo();
 if(!$r('rSaleLines').children.length)addRetailSaleLine();
}
function addRetailSaleLine(){
 const host=$r('rSaleLines'),row=document.createElement('div');row.className='formgrid';row.style.marginBottom='8px';
 row.innerHTML='<div class="field"><label>Item type</label><select class="rSaleType"><option value="handset">Handset</option><option value="accessory">Accessory</option></select></div><div class="field"><label>Product / handset</label><select class="rSaleProduct"></select></div><div class="field"><label>Quantity</label><input class="rSaleQty" type="number" min="1" step="1" value="1"></div><div class="field"><label>Unit price (K)</label><input class="rSalePrice" type="number" min="0" step=".01" value="0"></div><div class="actions"><button type="button" class="secondary rSaleRemove">Remove</button></div>';
 const type=row.querySelector('.rSaleType'),select=row.querySelector('.rSaleProduct'),price=row.querySelector('.rSalePrice'),qty=row.querySelector('.rSaleQty');
 function fill(){const handset=type.value==='handset';const list=handset?devices.filter(d=>d.branch_name===$r('rSaleBranch').value&&d.status==='In stock'):products.filter(p=>p.product_type!=='phone');select.innerHTML=list.map(x=>'<option value="'+x.id+'">'+escR(handset?x.inventory_code+' - '+x.brand_snapshot+' '+x.model_snapshot:x.brand+' '+x.model)+'</option>').join('');const x=list[0];price.value=handset?(x?.selling_price||0):(stocks.find(s=>Number(s.product_id)===Number(x?.id)&&s.branch_name===$r('rSaleBranch').value)?.selling_price||0);price.readOnly=handset;qty.disabled=handset;if(handset)qty.value=1;updateRetailSaleTotal()}
 type.onchange=fill;select.onchange=()=>{const x=(type.value==='handset'?devices:products).find(v=>Number(v.id)===Number(select.value));if(type.value==='handset')price.value=x?.selling_price||0;updateRetailSaleTotal()};
 [qty,price].forEach(el=>el.addEventListener('input',updateRetailSaleTotal));
 row.querySelector('.rSaleRemove').onclick=()=>{if(host.children.length===1){alert('A sale needs at least one item.');return}row.remove();updateRetailSaleTotal()};
 host.appendChild(row);fill();
}
function updateRetailSaleTotal(){const total=[...$r('rSaleLines').children].reduce((s,row)=>s+(Number(row.querySelector('.rSaleQty').value)||0)*(Number(row.querySelector('.rSalePrice').value)||0),0);$r('rSaleTotal').textContent='Total: '+cashR(total)}
async function saveRetailSale(){
 const branch=$r('rSaleBranch').value;if(!retailIsCeo()&&branch!==retailBranch()){alert('You can only sell for your branch.');return}
 const items=[...$r('rSaleLines').children].map(row=>({type:row.querySelector('.rSaleType').value,product_id:row.querySelector('.rSaleType').value==='accessory'?Number(row.querySelector('.rSaleProduct').value):undefined,device_id:row.querySelector('.rSaleType').value==='handset'?Number(row.querySelector('.rSaleProduct').value):undefined,quantity:Number(row.querySelector('.rSaleQty').value),unit_price:Number(row.querySelector('.rSalePrice').value)}));
 if(!items.length||items.some(x=>!((x.type==='handset'&&x.device_id)||(x.type==='accessory'&&x.product_id))||!Number.isInteger(x.quantity)||x.quantity<=0||!Number.isFinite(x.unit_price)||x.unit_price<0)){alert('Check every retail sale line.');return}
 const total=items.reduce((s,x)=>s+x.quantity*x.unit_price,0),paid=Number($r('rSalePaid').value);
 if(!Number.isFinite(paid)||paid<0||paid>total){alert('Amount paid must be between zero and the sale total.');return}
 if(!confirm('Save retail sale for '+cashR(total)+'?'))return;
 const payload={p_branch_name:branch,p_customer_name:$r('rSaleCustomer').value.trim(),p_customer_phone:$r('rSalePhone').value.trim(),p_items:items,p_amount_paid:paid,p_payment_method:$r('rSaleMethod').value,p_payment_reference:$r('rSaleReference').value.trim(),p_notes:$r('rSaleNotes').value.trim()};
 const pendingKey='raysis_retail_sale_pending';let pending=null;try{pending=JSON.parse(localStorage.getItem(pendingKey)||'null')}catch(_){}
 if(!pending||JSON.stringify(pending.payload)!==JSON.stringify(payload)){pending={payload,operationId:crypto.randomUUID()};localStorage.setItem(pendingKey,JSON.stringify(pending))}
 $r('retailSaveSale').disabled=true;
 const {data,error}=await supabaseClient.rpc('raysis_create_retail_sale',{...payload,p_client_operation_id:pending.operationId});
 $r('retailSaveSale').disabled=false;
 if(error){alert('Retail sale failed: '+error.message+' If this was a connection interruption, retry without changing the sale to safely reuse its operation ID.');return}
 localStorage.removeItem(pendingKey);
 $r('rSaleLines').innerHTML='';toggleR('retailSaleForm',false);await loadRetail();alert('Retail sale saved. Sale record #'+data+' is available in the main sales register.');
}
function fillRetailRepairSelects(){
 $r('rRepairDevice').innerHTML=devices.filter(d=>d.branch_name===retailBranch()||retailIsCeo()).map(d=>'<option value="'+d.id+'">'+escR(d.inventory_code+' - '+d.brand_snapshot+' '+d.model_snapshot+' ('+d.branch_name+')')+'</option>').join('');
}
async function saveRetailRepair(){
 const deviceId=Number($r('rRepairDevice').value),device=devices.find(d=>Number(d.id)===deviceId);if(!device){alert('Select a handset.');return}
 if(!retailIsCeo()&&device.branch_name!==retailBranch()){alert('You can only create repairs for your branch.');return}
 const payload={device_id:deviceId,branch_name:device.branch_name,customer_name:$r('rRepairCustomer').value.trim(),customer_phone:$r('rRepairPhone').value.trim()||null,issue_description:$r('rRepairIssue').value.trim(),created_by:window.session.userId,updated_by:window.session.userId};
 if(!payload.customer_name||!payload.issue_description){alert('Customer name and reported fault are required.');return}
 const {error}=await supabaseClient.from('retail_device_repairs').insert(payload);if(error){alert('Repair job not saved: '+error.message);return}
 toggleR('retailRepairForm',false);await loadRetail();
}
async function updateRetailRepair(id,status){
 const row=repairs.find(r=>Number(r.id)===Number(id));if(!row)return;
 const patch={status,updated_by:window.session.userId};
 if(status==='completed')patch.completed_at=new Date().toISOString();if(status==='collected')patch.collected_at=new Date().toISOString();
 const {error}=await supabaseClient.from('retail_device_repairs').update(patch).eq('id',id);if(error){alert('Repair update failed: '+error.message);return}await loadRetail();
}
window.updateRetailRepair=updateRetailRepair;
function fillRetailReturnSelects(){
 $r('rReturnSale').innerHTML=retailSales.map(s=>'<option value="'+s.id+'">'+escR(s.receipt_number+' - '+s.customer_name+' - '+cashR(s.total_amount))+'</option>').join('');
 fillRetailReturnItems();
}
function fillRetailReturnItems(){
 const sale=retailSales.find(s=>Number(s.id)===Number($r('rReturnSale').value));if(!sale)return;
 const type=$r('rReturnType').value,items=Array.isArray(sale.items)?sale.items:[];
 let list=[];
 if(type==='handset'){list=items.filter(x=>x.type==='handset').map(x=>{const d=devices.find(v=>Number(v.id)===Number(x.device_id));return {id:x.device_id,label:d?d.inventory_code+' '+d.brand_snapshot+' '+d.model_snapshot:'Handset #'+x.device_id}})}
 else{list=items.filter(x=>x.type==='accessory').map(x=>{const p=products.find(v=>Number(v.id)===Number(x.product_id));return {id:x.product_id,label:(p?p.brand+' '+p.model:'Product #'+x.product_id)+' (sold '+x.quantity+')'}})}
 $r('rReturnItem').innerHTML=list.map(x=>'<option value="'+x.id+'">'+escR(x.label)+'</option>').join('');
 $r('rReturnQty').disabled=type==='handset';if(type==='handset')$r('rReturnQty').value=1;
}
async function saveRetailReturn(){
 const sale=retailSales.find(s=>Number(s.id)===Number($r('rReturnSale').value));if(!sale){alert('Select a retail sale.');return}
 const type=$r('rReturnType').value,itemId=Number($r('rReturnItem').value),qty=Number($r('rReturnQty').value);
 if(!itemId||!Number.isInteger(qty)||qty<=0||!$r('rReturnReason').value.trim()){alert('Select a sold item, valid quantity and reason.');return}
 if(!confirm('Record this return? Disposition: '+$r('rReturnDisposition').value+'.'))return;
 const args={p_sale_id:sale.id,p_item_type:type,p_device_id:type==='handset'?itemId:null,p_product_id:type==='accessory'?itemId:null,p_quantity:qty,p_disposition:$r('rReturnDisposition').value,p_reason:$r('rReturnReason').value.trim()};
 const {data,error}=await supabaseClient.rpc('raysis_record_retail_return',args);if(error){alert('Return not saved: '+error.message);return}
 toggleR('retailReturnForm',false);await loadRetail();alert('Return recorded. Return record #'+data+'. Any customer refund must be processed separately.');
}
function fillRetailHandsetTransferSelects(){
 $r('rHtDevice').innerHTML=devices.filter(d=>d.status==='In stock'&&(retailIsCeo()||d.branch_name===retailBranch())).map(d=>'<option value="'+d.id+'">'+escR(d.inventory_code+' - '+d.brand_snapshot+' '+d.model_snapshot+' ('+d.branch_name+')')+'</option>').join('');
 if(!retailIsCeo())$r('rHtDestination').value=retailBranch()==='Mansa'?'Chinsali':'Mansa';
}
async function saveRetailHandsetTransfer(){
 const device=devices.find(d=>Number(d.id)===Number($r('rHtDevice').value));if(!device){alert('Select an in-stock handset.');return}
 const destination=$r('rHtDestination').value;if(destination===device.branch_name){alert('Destination must be the other branch.');return}
 if(!retailIsCeo()&&device.branch_name!==retailBranch()){alert('You can only dispatch a handset from your branch.');return}
 if(!confirm('Dispatch '+device.inventory_code+' from '+device.branch_name+' to '+destination+'? It will be unavailable until received.'))return;
 const {data,error}=await supabaseClient.rpc('raysis_dispatch_retail_handset',{p_device_id:device.id,p_destination_branch:destination,p_reference:$r('rHtReference').value.trim()||null,p_notes:$r('rHtNotes').value.trim()||null});
 if(error){alert('Handset transfer failed: '+error.message);return}
 toggleR('retailHandsetTransferForm',false);await loadRetail();alert('Handset dispatched. Transfer record #'+data+'.');
}
async function receiveRetailHandsetTransfer(id){
 if(!confirm('Confirm physical receipt of this handset at your branch?'))return;
 const {error}=await supabaseClient.rpc('raysis_receive_retail_handset',{p_transfer_id:Number(id)});
 if(error){alert('Handset receipt failed: '+error.message);return}
 await loadRetail();alert('Handset received into this branch inventory.');
}
window.receiveRetailHandsetTransfer=receiveRetailHandsetTransfer;
function renderRetail(){
 $r('retailPhoneCount').textContent=devices.length;$r('retailInStock').textContent=devices.filter(d=>d.status==='In stock').length;
 $r('retailSkuCount').textContent=stocks.length;$r('retailLowCount').textContent=stocks.filter(s=>s.quantity<=s.reorder_level).length;
 $r('retailProductsTable').innerHTML=products.length?'<table><thead><tr><th>Type</th><th>Brand / model</th><th>Variant</th><th>RAM / storage</th><th>Colour</th><th>SKU</th></tr></thead><tbody>'+products.map(p=>'<tr><td>'+escR(p.product_type)+'</td><td><b>'+escR(p.brand)+'</b> '+escR(p.model)+'</td><td>'+escR(p.variant)+'</td><td>'+escR([p.ram,p.storage].filter(Boolean).join(' / '))+'</td><td>'+escR(p.colour)+'</td><td>'+escR(p.sku)+'</td></tr>').join('')+'</tbody></table>':'<p class="empty">No catalogue items yet.</p>';
 $r('retailDevicesTable').innerHTML=devices.length?'<table><thead><tr><th>Inventory ID</th><th>Phone</th><th>IMEI 1 / 2</th><th>Serial</th><th>Branch</th><th>Cost / price</th><th>Warranty expiry</th><th>Status</th></tr></thead><tbody>'+devices.map(d=>'<tr><td>'+escR(d.inventory_code)+'</td><td>'+escR(d.brand_snapshot+' '+d.model_snapshot+' '+[d.ram,d.storage,d.colour].filter(Boolean).join(' / '))+'</td><td>'+escR(d.imei1)+'<br>'+escR(d.imei2)+'</td><td>'+escR(d.manufacturer_serial)+'</td><td>'+escR(d.branch_name)+'</td><td>'+cashR(d.purchase_cost)+' / '+cashR(d.selling_price)+'</td><td>'+escR(d.warranty_expires_on||'Not set')+'</td><td><span class="tag">'+escR(d.status)+'</span></td></tr>').join('')+'</tbody></table>':'<p class="empty">No phones received yet.</p>';
 $r('retailStocksTable').innerHTML=stocks.length?'<table><thead><tr><th>Product</th><th>Branch</th><th>Quantity</th><th>Reorder at</th><th>Cost / price</th><th>Stock alert</th><th>Action</th></tr></thead><tbody>'+stocks.map(s=>'<tr><td>'+escR((s.retail_products?.brand||'')+' '+(s.retail_products?.model||''))+'</td><td>'+escR(s.branch_name)+'</td><td>'+s.quantity+'</td><td>'+s.reorder_level+'</td><td>'+cashR(s.unit_cost)+' / '+cashR(s.selling_price)+'</td><td>'+(s.quantity<=s.reorder_level?'<span class="tag unpaid">Low stock</span>':'<span class="tag paid">OK</span>')+'</td><td><button class="small" onclick="window.receiveRetailStock('+Number(s.product_id)+',\''+s.branch_name+'\')">Receive</button> <button class="small secondary" onclick="window.adjustRetailStock('+Number(s.product_id)+',\''+s.branch_name+'\')">Adjust</button></td></tr>').join('')+'</tbody></table>':'<p class="empty">No accessory stock lines yet.</p>';
 $r('retailMovementsTable').innerHTML=movements.length?'<table><thead><tr><th>Date</th><th>Product</th><th>Branch</th><th>Movement</th><th>Change</th><th>Balance after</th><th>Reference</th></tr></thead><tbody>'+movements.map(m=>{const p=products.find(x=>Number(x.id)===Number(m.product_id));return '<tr><td>'+escR(m.created_at?new Date(m.created_at).toLocaleString():'-')+'</td><td>'+escR(p?(p.brand+' '+p.model):('Product #'+m.product_id))+'</td><td>'+escR(m.branch_name)+'</td><td>'+escR(m.movement_type)+'</td><td>'+((Number(m.quantity_change)>0?'+':'')+Number(m.quantity_change))+'</td><td>'+Number(m.quantity_after)+'</td><td>'+escR(m.reference||'-')+'</td></tr>'}).join('')+'</tbody></table>':'<p class="empty">No stock movements recorded yet.</p>';
 $r('retailSuppliersTable').innerHTML=suppliers.length?'<table><thead><tr><th>Supplier</th><th>Contact</th><th>Phone</th><th>Email</th><th>Address</th></tr></thead><tbody>'+suppliers.map(s=>'<tr><td>'+escR(s.supplier_name)+'</td><td>'+escR(s.contact_person)+'</td><td>'+escR(s.phone)+'</td><td>'+escR(s.email)+'</td><td>'+escR(s.address)+'</td></tr>').join('')+'</tbody></table>':'<p class="empty">No suppliers recorded.</p>';
 $r('retailPurchasesTable').innerHTML=purchases.length?'<table><thead><tr><th>Purchase</th><th>Date</th><th>Supplier</th><th>Branch</th><th>Invoice ref</th><th>Total</th><th>Status</th></tr></thead><tbody>'+purchases.map(p=>'<tr><td>'+escR(p.purchase_number)+'</td><td>'+escR(p.purchase_date)+'</td><td>'+escR(p.supplier_name_snapshot)+'</td><td>'+escR(p.branch_name)+'</td><td>'+escR(p.supplier_reference||'-')+'</td><td>'+cashR(p.subtotal)+'</td><td>'+escR(p.status)+'</td></tr>').join('')+'</tbody></table>':'<p class="empty">No purchases recorded.</p>';
 $r('retailHandsetTransfersTable').innerHTML=handsetTransfers.length?'<table><thead><tr><th>Transfer</th><th>Handset</th><th>From</th><th>To</th><th>Status</th><th>Action</th></tr></thead><tbody>'+handsetTransfers.map(t=>{const d=devices.find(x=>Number(x.id)===Number(t.device_id));const canReceive=t.status==='dispatched'&&(retailIsCeo()||retailBranch()===t.destination_branch);return '<tr><td>'+escR(t.transfer_number)+'</td><td>'+escR(d?d.inventory_code:'Device #'+t.device_id)+'</td><td>'+escR(t.source_branch)+'</td><td>'+escR(t.destination_branch)+'</td><td>'+escR(t.status)+'</td><td>'+(canReceive?'<button class="small" onclick="window.receiveRetailHandsetTransfer('+t.id+')">Confirm receipt</button>':'-')+'</td></tr>'}).join('')+'</tbody></table>':'<p class="empty">No handset transfers recorded.</p>';
 $r('retailReturnsTable').innerHTML=returns.length?'<table><thead><tr><th>Return</th><th>Sale</th><th>Item</th><th>Qty</th><th>Disposition</th><th>Reason</th><th>Date</th></tr></thead><tbody>'+returns.map(r=>'<tr><td>'+escR(r.return_number)+'</td><td>'+escR((retailSales.find(s=>Number(s.id)===Number(r.sale_id))||{}).receipt_number||('#'+r.sale_id))+'</td><td>'+escR(r.item_type==='handset'?'Handset #'+r.device_id:'Product #'+r.product_id)+'</td><td>'+r.quantity+'</td><td>'+escR(r.disposition)+'</td><td>'+escR(r.reason)+'</td><td>'+escR((r.created_at||'').slice(0,10))+'</td></tr>').join('')+'</tbody></table>':'<p class="empty">No returns recorded.</p>';
 $r('retailSalesTable').innerHTML=retailSales.length?'<table><thead><tr><th>Receipt</th><th>Date</th><th>Customer</th><th>Total</th><th>Paid</th><th>Balance</th></tr></thead><tbody>'+retailSales.map(s=>'<tr><td>'+escR(s.receipt_number)+'</td><td>'+escR(s.transaction_date)+'</td><td>'+escR(s.customer_name)+'</td><td>'+cashR(s.total_amount)+'</td><td>'+cashR(s.amount_paid)+'</td><td>'+cashR(Number(s.total_amount)-Number(s.amount_paid))+'</td></tr>').join('')+'</tbody></table>':'<p class="empty">No retail sales yet.</p>';
 $r('retailRepairsTable').innerHTML=repairs.length?'<table><thead><tr><th>Job</th><th>Device</th><th>Customer</th><th>Issue</th><th>Status</th><th>Update</th></tr></thead><tbody>'+repairs.map(r=>{const d=devices.find(x=>Number(x.id)===Number(r.device_id));const opts=['received','diagnosing','awaiting_parts','in_repair','completed','collected','unrepairable'].map(s=>'<option '+(s===r.status?'selected':'')+' value="'+s+'">'+s.replaceAll('_',' ')+'</option>').join('');return '<tr><td>#'+r.id+'</td><td>'+escR(d?d.inventory_code:'Device #'+r.device_id)+'</td><td>'+escR(r.customer_name)+'</td><td>'+escR(r.issue_description)+'</td><td>'+escR(r.status)+'</td><td><select onchange="window.updateRetailRepair('+r.id+',this.value)">'+opts+'</select></td></tr>'}).join('')+'</tbody></table>':'<p class="empty">No repair jobs recorded.</p>';
 $r('retailTransfersTable').innerHTML=transfers.length?'<table><thead><tr><th>Transfer</th><th>Product</th><th>Quantity</th><th>From</th><th>To</th><th>Status</th><th>Action</th></tr></thead><tbody>'+transfers.map(t=>{const p=products.find(x=>Number(x.id)===Number(t.product_id));const canReceive=t.status==='dispatched'&&(retailIsCeo()||retailBranch()===t.destination_branch);return '<tr><td>'+escR(t.transfer_number)+'</td><td>'+escR(p?p.brand+' '+p.model:'Product #'+t.product_id)+'</td><td>'+t.quantity+'</td><td>'+escR(t.source_branch)+'</td><td>'+escR(t.destination_branch)+'</td><td>'+escR(t.status)+'</td><td>'+(canReceive?'<button class="small" onclick="window.receiveRetailTransfer('+Number(t.id)+')">Confirm receipt</button>':'-')+'</td></tr>'}).join('')+'</tbody></table>':'<p class="empty">No branch transfers recorded.</p>';
 fillRSelects();fillRetailPurchaseSelects();fillRetailHandsetPurchaseSelects();fillRetailTransferSelects();
}
async function adjustRetailStock(productId,branch){
 if(!window.session||!window.supabaseClient){alert('Sign in before adjusting stock.');return}
 if(!retailIsCeo()&&branch!==retailBranch()){alert('You can only adjust stock for your own branch.');return}
 const changeText=prompt('Enter quantity change. Use a positive number to add stock or a negative number to remove stock:');
 if(changeText===null)return;
 const change=Number(changeText);
 if(!Number.isInteger(change)||change===0){alert('Enter a whole number other than zero.');return}
 const reference=prompt('Enter the stock adjustment reference (e.g. count correction, damaged items, supplier delivery):');
 if(reference===null)return;
 const notes=prompt('Optional notes for the stock movement:')||'';
 if(change<0&&!confirm('Confirm removal of '+Math.abs(change)+' unit(s) from '+branch+' stock?'))return;
 const {error}=await supabaseClient.rpc('raysis_adjust_retail_accessory_stock',{p_product_id:Number(productId),p_branch_name:branch,p_quantity_change:change,p_movement_type:'adjustment',p_reference:reference.trim()||'Manual adjustment',p_notes:notes.trim()||null});
 if(error){alert('Stock adjustment was not completed: '+error.message);return}
 await loadRetail();
 alert('Stock adjusted successfully. The movement has been recorded.');
}
window.adjustRetailStock=adjustRetailStock;
window.receiveRetailTransfer=receiveRetailTransfer;
async function receiveRetailStock(productId,branch){
 if(!window.session||!window.supabaseClient){alert('Sign in before receiving stock.');return}
 if(!retailIsCeo()&&branch!==retailBranch()){alert('You can only receive stock for your own branch.');return}
 const quantityText=prompt('Enter the quantity received from the supplier:');
 if(quantityText===null)return;
 const quantity=Number(quantityText);
 if(!Number.isInteger(quantity)||quantity<=0){alert('Enter a positive whole number.');return}
 const reference=prompt('Enter supplier invoice or delivery reference:');
 if(reference===null)return;
 const notes=prompt('Optional supplier or delivery notes:')||'';
 if(!confirm('Record '+quantity+' unit(s) received into '+branch+' stock?'))return;
 const {error}=await supabaseClient.rpc('raysis_adjust_retail_accessory_stock',{p_product_id:Number(productId),p_branch_name:branch,p_quantity_change:quantity,p_movement_type:'purchase',p_reference:reference.trim()||'Supplier delivery',p_notes:notes.trim()||null});
 if(error){alert('Stock receipt was not completed: '+error.message);return}
 await loadRetail();
 alert('Supplier stock receipt recorded. The stock movement is in the history.');
}
window.receiveRetailStock=receiveRetailStock;
async function saveRetailSupplier(){
 const payload={supplier_name:$r('rSupName').value.trim(),contact_person:$r('rSupContact').value.trim()||null,phone:$r('rSupPhone').value.trim()||null,email:$r('rSupEmail').value.trim()||null,address:$r('rSupAddress').value.trim()||null,tax_number:$r('rSupTax').value.trim()||null,notes:$r('rSupNotes').value.trim()||null,created_by:window.session.userId};
 if(!payload.supplier_name){alert('Enter the supplier name.');return}
 const {error}=await supabaseClient.from('retail_suppliers').insert(payload);if(error){alert('Supplier was not saved: '+error.message);return}
 ['rSupName','rSupContact','rSupPhone','rSupEmail','rSupAddress','rSupTax','rSupNotes'].forEach(id=>$r(id).value='');toggleR('retailSupplierForm',false);await loadRetail();
}
async function saveRetailPurchase(){
 const supplierId=Number($r('rPurSupplier').value),branch=$r('rPurBranch').value;
 if(!supplierId){alert('Select a supplier.');return}
 if(!retailIsCeo()&&branch!==retailBranch()){alert('You can only receive purchases for your branch.');return}
 const rows=[...$r('rPurLines').children];
 const items=rows.map(row=>({product_id:Number(row.querySelector('.rPurLineProduct').value),quantity:Number(row.querySelector('.rPurLineQty').value),unit_cost:Number(row.querySelector('.rPurLineCost').value)}));
 if(!items.length||items.some(x=>!x.product_id||!Number.isInteger(x.quantity)||x.quantity<=0||!Number.isFinite(x.unit_cost)||x.unit_cost<0)){alert('Check every purchase line: select a product, enter a positive whole quantity and a valid unit cost.');return}
 const total=items.reduce((sum,x)=>sum+x.quantity*x.unit_cost,0);
 if(!confirm('Save '+items.length+' purchase line(s), total '+cashR(total)+', and receive stock into '+branch+'?'))return;
 const {data,error}=await supabaseClient.rpc('raysis_receive_retail_purchase',{p_supplier_id:supplierId,p_branch_name:branch,p_supplier_reference:$r('rPurReference').value.trim()||null,p_notes:$r('rPurNotes').value.trim()||null,p_items:items});
 if(error){alert('Purchase was not recorded: '+error.message);return}
 $r('rPurLines').innerHTML='';$r('rPurReference').value='';$r('rPurNotes').value='';toggleR('retailPurchaseForm',false);await loadRetail();alert('Purchase '+data+' saved and all stock lines received successfully.');
}
async function saveRProduct(){
 const payload={product_type:$r('rpType').value,brand:$r('rpBrand').value.trim(),model:$r('rpModel').value.trim(),variant:$r('rpVariant').value.trim()||null,ram:$r('rpRam').value.trim()||null,storage:$r('rpStorage').value.trim()||null,colour:$r('rpColour').value.trim()||null,category:$r('rpCategory').value.trim()||null,sku:$r('rpSku').value.trim()||null,created_by:session.userId};
 if(!payload.brand||!payload.model){alert('Enter brand and model/product name.');return}
 const {error}=await supabaseClient.from('retail_products').insert(payload);if(error){alert(error.message);return}
 toggleR('retailProductForm',false);['rpBrand','rpModel','rpVariant','rpRam','rpStorage','rpColour','rpCategory','rpSku'].forEach(id=>$r(id).value='');await loadRetail();
}
async function saveRDevice(){
 const product=products.find(p=>String(p.id)===$r('rdProduct').value);if(!product){alert('Create a phone catalogue item first.');return}
 const imei1=$r('rdImei1').value.replace(/[^0-9]/g,''),imei2=$r('rdImei2').value.replace(/[^0-9]/g,'');
 if(!imei1&&!$r('rdSerial').value.trim()){alert('Enter IMEI 1 or the manufacturer serial number.');return}
 if(imei1&&imei1.length!==15){alert('IMEI 1 should contain 15 digits.');return}
 if(imei2&&imei2.length!==15){alert('IMEI 2 should contain 15 digits.');return}
 const branch=$r('rdBranch').value;
 const payload={inventory_code:$r('rdCode').value.trim()||('RYS-'+branch[0].toUpperCase()+'-'+Date.now()),product_id:product.id,brand_snapshot:product.brand,model_snapshot:product.model,ram:product.ram,storage:product.storage,colour:product.colour,imei1:imei1||null,imei2:imei2||null,manufacturer_serial:$r('rdSerial').value.trim()||null,purchase_cost:Number($r('rdCost').value)||0,selling_price:Number($r('rdPrice').value)||0,supplier_name:$r('rdSupplier').value.trim()||null,branch_name:branch,status:'In stock',notes:$r('rdNotes').value.trim()||null,created_by:session.userId,updated_by:session.userId};
 const {error}=await supabaseClient.from('retail_devices').insert(payload);if(error){alert(error.message);return}
 toggleR('retailDeviceForm',false);['rdCode','rdImei1','rdImei2','rdSerial','rdSupplier','rdNotes'].forEach(id=>$r(id).value='');await loadRetail();
}
async function saveRStock(){
 const product=products.find(p=>String(p.id)===$r('rsProduct').value);if(!product){alert('Create an accessory/electronics catalogue item first.');return}
 const branch=$r('rsBranch').value,qty=Math.max(0,Number($r('rsQty').value)||0);
 const {data:existing,error:readErr}=await supabaseClient.from('retail_accessory_stock').select('id').eq('product_id',product.id).eq('branch_name',branch).maybeSingle();
 if(readErr){alert(readErr.message);return}if(existing){alert('This product already has a stock line at this branch. Use stock adjustment in the next inventory stage.');return}
 const {error}=await supabaseClient.from('retail_accessory_stock').insert({product_id:product.id,branch_name:branch,quantity:0,reorder_level:Number($r('rsReorder').value)||0,unit_cost:Number($r('rsCost').value)||0,selling_price:Number($r('rsPrice').value)||0});
 if(error){alert(error.message);return}
 if(qty){const {error:moveErr}=await supabaseClient.rpc('raysis_adjust_retail_accessory_stock',{p_product_id:product.id,p_branch_name:branch,p_quantity_change:qty,p_movement_type:'opening',p_reference:'Opening stock',p_notes:'Initial stock setup'});if(moveErr){alert('Stock line saved but opening movement failed: '+moveErr.message);await loadRetail();return}}
 toggleR('retailStockForm',false);await loadRetail();
}
window.showRetailPage=showRetailPage;
document.addEventListener('DOMContentLoaded',ensureRetailUI);
const mo=new MutationObserver(()=>{if($r('app')&&!$r('app').classList.contains('hidden'))ensureRetailUI()});
mo.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
})();
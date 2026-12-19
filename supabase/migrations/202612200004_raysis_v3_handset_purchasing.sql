-- Serialized handset receiving linked to supplier purchases. V3 staging only.
BEGIN;
ALTER TABLE public.retail_devices ADD COLUMN IF NOT EXISTS purchase_id bigint REFERENCES public.retail_purchases(id);
ALTER TABLE public.retail_devices ADD COLUMN IF NOT EXISTS supplier_id bigint REFERENCES public.retail_suppliers(id);
ALTER TABLE public.retail_purchase_items ADD COLUMN IF NOT EXISTS device_id bigint REFERENCES public.retail_devices(id);

CREATE OR REPLACE FUNCTION public.raysis_receive_retail_handset_purchase(
 p_supplier_id bigint,p_branch_name text,p_supplier_reference text,p_notes text,p_devices jsonb
) RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
DECLARE v_profile public.profiles%ROWTYPE; v_supplier public.retail_suppliers%ROWTYPE;
 v_item jsonb; v_product public.retail_products%ROWTYPE; v_purchase_id bigint;
 v_device_id bigint; v_total numeric(12,2):=0; v_cost numeric(12,2); v_price numeric(12,2);
 v_imei1 text; v_imei2 text; v_serial text; v_code text; v_count integer:=0;
BEGIN
 SELECT * INTO v_profile FROM public.profiles WHERE id=auth.uid();
 IF NOT FOUND OR v_profile.role NOT IN ('ceo','branch_user') THEN RAISE EXCEPTION 'Authenticated Raysis profile required'; END IF;
 IF p_branch_name NOT IN ('Mansa','Chinsali') OR (v_profile.role<>'ceo' AND v_profile.branch_name IS DISTINCT FROM p_branch_name) THEN
  RAISE EXCEPTION 'You cannot receive handsets for this branch';
 END IF;
 SELECT * INTO v_supplier FROM public.retail_suppliers WHERE id=p_supplier_id AND active=true;
 IF NOT FOUND THEN RAISE EXCEPTION 'Active supplier not found'; END IF;
 IF jsonb_typeof(p_devices)<>'array' OR jsonb_array_length(p_devices)=0 THEN RAISE EXCEPTION 'At least one handset is required'; END IF;
 FOR v_item IN SELECT value FROM jsonb_array_elements(p_devices) LOOP
  SELECT * INTO v_product FROM public.retail_products WHERE id=(v_item->>'product_id')::bigint AND active=true AND product_type='phone';
  IF NOT FOUND THEN RAISE EXCEPTION 'Select an active phone catalogue product for every handset'; END IF;
  v_cost:=(v_item->>'purchase_cost')::numeric;v_price:=(v_item->>'selling_price')::numeric;
  IF v_cost<0 OR v_price<0 THEN RAISE EXCEPTION 'Handset costs and prices cannot be negative'; END IF;
  v_imei1:=NULLIF(regexp_replace(COALESCE(v_item->>'imei1',''),'[^0-9]','','g'),'');
  v_imei2:=NULLIF(regexp_replace(COALESCE(v_item->>'imei2',''),'[^0-9]','','g'),'');
  v_serial:=NULLIF(btrim(COALESCE(v_item->>'manufacturer_serial','')),'');
  IF v_imei1 IS NULL AND v_serial IS NULL THEN RAISE EXCEPTION 'Each handset needs IMEI 1 or a manufacturer serial number'; END IF;
  IF v_imei1 IS NOT NULL AND length(v_imei1) NOT BETWEEN 14 AND 16 THEN RAISE EXCEPTION 'IMEI 1 must contain 14 to 16 digits'; END IF;
  IF v_imei2 IS NOT NULL AND length(v_imei2) NOT BETWEEN 14 AND 16 THEN RAISE EXCEPTION 'IMEI 2 must contain 14 to 16 digits'; END IF;
  v_total:=v_total+v_cost;
 END LOOP;
 INSERT INTO public.retail_purchases(purchase_number,supplier_id,supplier_name_snapshot,supplier_reference,branch_name,subtotal,notes,created_by)
 VALUES('RYP-H-'||left(upper(p_branch_name),1)||'-'||to_char(clock_timestamp(),'YYMMDDHH24MISSMS'),
  v_supplier.id,v_supplier.supplier_name,NULLIF(btrim(p_supplier_reference),''),p_branch_name,v_total,NULLIF(btrim(p_notes),''),auth.uid())
 RETURNING id INTO v_purchase_id;
 FOR v_item IN SELECT value FROM jsonb_array_elements(p_devices) LOOP
  SELECT * INTO v_product FROM public.retail_products WHERE id=(v_item->>'product_id')::bigint;
  v_cost:=(v_item->>'purchase_cost')::numeric;v_price:=(v_item->>'selling_price')::numeric;
  v_imei1:=NULLIF(regexp_replace(COALESCE(v_item->>'imei1',''),'[^0-9]','','g'),'');
  v_imei2:=NULLIF(regexp_replace(COALESCE(v_item->>'imei2',''),'[^0-9]','','g'),'');
  v_serial:=NULLIF(btrim(COALESCE(v_item->>'manufacturer_serial','')),'');
  v_code:='RYS-'||left(upper(p_branch_name),1)||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
  INSERT INTO public.retail_devices(inventory_code,product_id,brand_snapshot,model_snapshot,ram,storage,colour,
   imei1,imei2,manufacturer_serial,purchase_cost,selling_price,supplier_name,supplier_id,purchase_id,
   branch_name,status,received_date,notes,created_by,updated_by)
  VALUES(v_code,v_product.id,v_product.brand,v_product.model,v_product.ram,v_product.storage,v_product.colour,
   v_imei1,v_imei2,v_serial,v_cost,v_price,v_supplier.supplier_name,v_supplier.id,v_purchase_id,
   p_branch_name,'In stock',current_date,NULLIF(btrim(COALESCE(v_item->>'notes','')),''),auth.uid(),auth.uid())
  RETURNING id INTO v_device_id;
  INSERT INTO public.retail_purchase_items(purchase_id,product_id,quantity,unit_cost,device_id)
  VALUES(v_purchase_id,v_product.id,1,v_cost,v_device_id);
  v_count:=v_count+1;
 END LOOP;
 RETURN v_purchase_id;
END; $$;
REVOKE ALL ON FUNCTION public.raysis_receive_retail_handset_purchase(bigint,text,text,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.raysis_receive_retail_handset_purchase(bigint,text,text,text,jsonb) TO authenticated;
COMMIT;

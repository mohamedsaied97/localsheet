export const SAMPLE_RECONCILE_DATA = {
  fileA: {
    fileName: 'ERP_Payment_Orders.xlsx',
    sheetName: 'Orders',
    headers: ['Order_ID', 'Branch', 'Qty_Ordered', 'Total_Amount', 'Status'],
    rows: [
      { Order_ID: 'ORD-1001', Branch: 'London Central', Qty_Ordered: 50, Total_Amount: 25000, Status: 'Approved' },
      { Order_ID: 'ORD-1002', Branch: 'Berlin Hub', Qty_Ordered: 30, Total_Amount: 15000, Status: 'Approved' },
      { Order_ID: 'ORD-1003', Branch: 'New York East', Qty_Ordered: 100, Total_Amount: 50000, Status: 'Approved' },
      { Order_ID: 'ORD-1004', Branch: 'Toronto Branch', Qty_Ordered: 20, Total_Amount: 10000, Status: 'Approved' },
      { Order_ID: 'ORD-1005', Branch: 'Singapore Hub', Qty_Ordered: 75, Total_Amount: 37500, Status: 'Pending' },
      { Order_ID: 'ORD-1006', Branch: 'Frankfurt Outlet', Qty_Ordered: 40, Total_Amount: 20000, Status: 'Approved' },
      { Order_ID: 'ORD-1007', Branch: 'Dubai Logistics', Qty_Ordered: 60, Total_Amount: 30000, Status: 'Approved' },
      { Order_ID: 'ORD-1008', Branch: 'Amsterdam West', Qty_Ordered: 25, Total_Amount: 12500, Status: 'Approved' },
    ],
    rowCount: 8,
  },
  fileB: {
    fileName: 'WMS_Dispatch_Log.csv',
    sheetName: 'Dispatch',
    headers: ['Ref_No', 'Destination', 'Qty_Shipped', 'Invoice_Value', 'Dispatch_Status'],
    rows: [
      { Ref_No: 'ORD-1001', Destination: 'London Central', Qty_Shipped: 50, Invoice_Value: 25000, Dispatch_Status: 'Approved' },
      { Ref_No: 'ORD-1002', Destination: 'Berlin Hub', Qty_Shipped: 28, Invoice_Value: 14000, Dispatch_Status: 'Approved' },
      { Ref_No: 'ORD-1003', Destination: 'New York East', Qty_Shipped: 100, Invoice_Value: 50000, Dispatch_Status: 'Approved' },
      { Ref_No: 'ORD-1005', Destination: 'Singapore Hub', Qty_Shipped: 75, Invoice_Value: 37500, Dispatch_Status: 'Approved' },
      { Ref_No: 'ORD-1006', Destination: 'Frankfurt Outlet', Qty_Shipped: 40, Invoice_Value: 20000, Dispatch_Status: 'Approved' },
      { Ref_No: 'ORD-1007', Destination: 'Dubai Logistics', Qty_Shipped: 55, Invoice_Value: 27500, Dispatch_Status: 'Approved' },
      { Ref_No: 'ORD-1008', Destination: 'Amsterdam West', Qty_Shipped: 25, Invoice_Value: 12500, Dispatch_Status: 'Approved' },
      { Ref_No: 'ORD-1009', Destination: 'Sydney Hub', Qty_Shipped: 15, Invoice_Value: 7500, Dispatch_Status: 'Approved' },
    ],
    rowCount: 8,
  },
  suggestedMapping: {
    keyColA: 'Order_ID',
    keyColB: 'Ref_No',
    comparePairs: [
      { colA: 'Qty_Ordered', colB: 'Qty_Shipped' },
      { colA: 'Total_Amount', colB: 'Invoice_Value' },
      { colA: 'Status', colB: 'Dispatch_Status' },
    ],
  },
};

export const SAMPLE_TRACE_DATA = {
  file: {
    fileName: 'Hardware_Asset_Movements_2026.csv',
    sheetName: 'Movements',
    headers: ['Serial_No', 'Event_Date', 'Action_Status', 'Location', 'Remarks'],
    rows: [
      { Serial_No: 'SN-RTR-9001', Event_Date: '2026-11-01 09:00', Action_Status: 'Received at Hub', Location: 'Central Warehouse', Remarks: 'Batch #412 QC Passed' },
      { Serial_No: 'SN-RTR-9001', Event_Date: '2026-11-03 14:20', Action_Status: 'Dispatched', Location: 'In Transit → Toronto', Remarks: 'Manifest #8812' },
      { Serial_No: 'SN-RTR-9001', Event_Date: '2026-11-04 10:15', Action_Status: 'Branch Stock', Location: 'Toronto Outlet', Remarks: 'Signed by Branch Supervisor' },
      { Serial_No: 'SN-RTR-9001', Event_Date: '2026-11-06 16:40', Action_Status: 'Delivered to Customer', Location: 'Toronto Outlet', Remarks: 'Activated on Contract #7721' },

      { Serial_No: 'SN-RTR-9002', Event_Date: '2026-11-01 09:05', Action_Status: 'Received at Hub', Location: 'Central Warehouse', Remarks: 'Batch #412 QC Passed' },
      { Serial_No: 'SN-RTR-9002', Event_Date: '2026-11-02 11:30', Action_Status: 'Dispatched', Location: 'In Transit → Frankfurt', Remarks: 'Manifest #8805' },
      { Serial_No: 'SN-RTR-9002', Event_Date: '2026-11-03 09:50', Action_Status: 'Branch Stock', Location: 'Frankfurt Outlet', Remarks: 'Scanned into WMS' },
      { Serial_No: 'SN-RTR-9002', Event_Date: '2026-11-08 13:10', Action_Status: 'Returned / RMA', Location: 'Frankfurt Outlet', Remarks: 'Power adapter fault reported' },
      { Serial_No: 'SN-RTR-9002', Event_Date: '2026-11-10 15:00', Action_Status: 'Under Inspection', Location: 'Central Maintenance', Remarks: 'Awaiting replacement approval' },

      { Serial_No: 'SN-RTR-9003', Event_Date: '2026-11-02 08:30', Action_Status: 'Received at Hub', Location: 'Central Warehouse', Remarks: 'Batch #415' },
      { Serial_No: 'SN-RTR-9003', Event_Date: '2026-11-05 17:00', Action_Status: 'Dispatched', Location: 'In Transit → New York East', Remarks: 'Delayed due to route audit' },

      { Serial_No: 'SN-RTR-9004', Event_Date: '2026-11-04 10:00', Action_Status: 'Received at Hub', Location: 'Central Warehouse', Remarks: 'Batch #418' },
      { Serial_No: 'SN-RTR-9004', Event_Date: '2026-11-05 12:15', Action_Status: 'Dispatched', Location: 'In Transit → Berlin Hub', Remarks: 'Manifest #8840' },
      { Serial_No: 'SN-RTR-9004', Event_Date: '2026-11-06 09:20', Action_Status: 'Branch Stock', Location: 'Berlin Hub', Remarks: 'Ready for issuance' },

      { Serial_No: 'SN-RTR-9005', Event_Date: '2026-11-07 11:00', Action_Status: 'Received at Hub', Location: 'Central Warehouse', Remarks: 'Batch #420' },
      { Serial_No: 'SN-RTR-9005', Event_Date: '2026-11-09 14:45', Action_Status: 'Dispatched', Location: 'In Transit → Singapore', Remarks: 'Manifest #8891' },
      { Serial_No: 'SN-RTR-9005', Event_Date: '2026-11-10 10:05', Action_Status: 'Branch Stock', Location: 'Singapore Outlet', Remarks: 'Verified' },
      { Serial_No: 'SN-RTR-9005', Event_Date: '2026-11-12 18:20', Action_Status: 'Delivered to Customer', Location: 'Singapore Outlet', Remarks: 'Activated on Contract #7904' },
    ],
    rowCount: 18,
  },
  suggestedMapping: {
    entityCol: 'Serial_No',
    dateCol: 'Event_Date',
    statusCol: 'Action_Status',
    locationCol: 'Location',
    notesCol: 'Remarks',
  },
};

export const SAMPLE_ENRICH_DATA = {
  fileA: {
    fileName: 'ERP_Dispatch_Orders.xlsx',
    sheetName: 'ERP_Orders',
    headers: ['Order_No', 'Plan_Date', 'Branch_Code', 'Item_Code', 'Qty'],
    rows: [
      { Order_No: 'ORD-501', Plan_Date: '2026-11-01', Branch_Code: 'BR-101', Item_Code: 'SKU-PRO-01', Qty: 50 },
      { Order_No: 'ORD-502', Plan_Date: '2026-11-02', Branch_Code: 'BR-205', Item_Code: 'SKU-MAX-02', Qty: 30 },
      { Order_No: 'ORD-503', Plan_Date: '2026-11-10', Branch_Code: 'BR-101', Item_Code: 'SKU-PRO-01', Qty: 50 },
      { Order_No: 'ORD-504', Plan_Date: '2026-11-12', Branch_Code: 'BR-310', Item_Code: 'SKU-STD-05', Qty: 20 },
      { Order_No: 'ORD-505', Plan_Date: '2026-11-15', Branch_Code: 'BR-205', Item_Code: 'SKU-MAX-02', Qty: 40 },
    ],
    rowCount: 5,
  },
  fileB: {
    fileName: 'WMS_Branch_Transactions.csv',
    sheetName: 'WMS_Tx',
    headers: ['WMS_Tx_No', 'Tx_Date', 'Branch', 'SKU', 'Count'],
    rows: [
      { WMS_Tx_No: 'TX-90011', Tx_Date: '2026-11-03', Branch: 'BR-101', SKU: 'SKU-PRO-01', Count: 50 },
      { WMS_Tx_No: 'TX-90014', Tx_Date: '2026-11-05', Branch: 'BR-205', SKU: 'SKU-MAX-02', Count: 30 },
      { WMS_Tx_No: 'TX-90028', Tx_Date: '2026-11-13', Branch: 'BR-101', SKU: 'SKU-PRO-01', Count: 50 },
      { WMS_Tx_No: 'TX-90031', Tx_Date: '2026-11-14', Branch: 'BR-310', SKU: 'SKU-STD-05', Count: 20 },
      { WMS_Tx_No: 'TX-90041', Tx_Date: '2026-11-16', Branch: 'BR-205', SKU: 'SKU-MAX-02', Count: 25 },
      { WMS_Tx_No: 'TX-90042', Tx_Date: '2026-11-17', Branch: 'BR-205', SKU: 'SKU-MAX-02', Count: 15 },
      { WMS_Tx_No: 'TX-90099', Tx_Date: '2026-11-18', Branch: 'BR-999', SKU: 'SKU-PRO-01', Count: 10 },
    ],
    rowCount: 7,
  },
  suggestedMapping: {
    matchPairs: [
      { colA: 'Branch_Code', colB: 'Branch' },
      { colA: 'Item_Code', colB: 'SKU' },
    ],
    qtyColA: 'Qty',
    qtyColB: 'Count',
    pullColsB: ['WMS_Tx_No', 'Tx_Date'],
    dateColA: 'Plan_Date',
    dateColB: 'Tx_Date',
  },
};
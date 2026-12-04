export interface Stock {
  sku: string;
  quantity: number;
  reserved: number;
  unitPriceCents: number;
}

export function available(stock: Stock): number {
  return stock.quantity - stock.reserved;
}

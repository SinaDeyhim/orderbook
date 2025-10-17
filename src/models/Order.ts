export type OrderSide = 'buy' | 'sell';

export type OrderStatus = 'active' | 'cancelled' | 'filled';

export interface Order {
  orderId: string;
  pair: string;
  side: OrderSide;
  price: number;
  quantity: number;
  timestamp: number;
  status: OrderStatus;
}

export interface CreateOrderRequest {
  pair: string;
  side: OrderSide;
  price: number;
  quantity: number;
}

export interface CreateOrderResponse {
  orderId: string;
  status: OrderStatus;
  timestamp: number;
}

export interface CancelOrderResponse {
  success: boolean;
  message: string;
}

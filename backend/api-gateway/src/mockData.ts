export const mockUsers = [
  {
    id: 'user_1',
    email: 'customer@example.com',
    fullName: 'Jane Doe',
    password: 'password123',
    role: 'customer' as const,
  },
  {
    id: 'user_2',
    email: 'admin@example.com',
    fullName: 'Admin User',
    password: 'admin123',
    role: 'admin' as const,
  },
];

export const mockRestaurants = [
  {
    id: 'rest_1',
    name: 'Green Bowl',
    cuisine: 'Healthy',
    rating: 4.8,
    deliveryTime: 25,
    isOpen: true,
    menu: [
      {
        id: 'item_1',
        name: 'Avocado Bowl',
        description: 'Rice, avocado, greens',
        price: 12.5,
        category: 'Bowls',
      },
      {
        id: 'item_2',
        name: 'Salmon Wrap',
        description: 'Fresh salmon wrap',
        price: 14.0,
        category: 'Wraps',
      },
    ],
  },
  {
    id: 'rest_2',
    name: 'Fire Pizza',
    cuisine: 'Italian',
    rating: 4.6,
    deliveryTime: 30,
    isOpen: true,
    menu: [
      {
        id: 'item_3',
        name: 'Margherita Pizza',
        description: 'Classic pizza',
        price: 18.0,
        category: 'Pizza',
      },
      {
        id: 'item_4',
        name: 'Pesto Pasta',
        description: 'Fresh basil pesto pasta',
        price: 16.5,
        category: 'Pasta',
      },
    ],
  },
];

export const mockOrders = [
  {
    id: 'ord_1',
    customerId: 'user_1',
    restaurantId: 'rest_1',
    items: [{ menuItemId: 'item_1', quantity: 2, unitPrice: 12.5 }],
    status: 'pending',
    total: 25,
    createdAt: new Date().toISOString(),
  },
];

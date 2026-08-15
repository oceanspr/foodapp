import { useEffect, useMemo, useState } from 'react';
import { Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';

type Role = 'customer' | 'restaurant' | 'admin';

type User = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
};

type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
};

type Restaurant = {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  deliveryTime: number;
  isOpen: boolean;
  menu: MenuItem[];
};

type Order = {
  id: string;
  customerId: string;
  restaurantId: string;
  items: { menuItemId: string; quantity: number; unitPrice: number }[];
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed';
  total: number;
  createdAt: string;
};

type DeliveryInfo = {
  address: string;
  city: string;
  zipCode: string;
  phone: string;
  notes: string;
};

const API_URL = 'http://localhost:3000';

async function apiFetch<T>(path: string, init?: RequestInit, token?: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.message || 'Request failed');
  }

  return payload.data as T;
}

function AppShell() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('foodapp_token'));
  const [cart, setCart] = useState<Record<string, number>>({});
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [deliveryInfo, setDeliveryInfo] = useState<DeliveryInfo>({
    address: '',
    city: '',
    zipCode: '',
    phone: '',
    notes: '',
  });
  const navigate = useNavigate();

  useEffect(() => {
    if (!user && token) {
      const storedUser = localStorage.getItem('foodapp_user');
      if (storedUser) setUser(JSON.parse(storedUser));
    }
  }, [token, user]);

  useEffect(() => {
    if (!token) return;
    apiFetch<Restaurant[]>('/api/restaurants', { method: 'GET' }, token)
      .then(setRestaurants)
      .catch(() => setRestaurants([]));

    apiFetch<Order[]>('/api/orders', { method: 'GET' }, token)
      .then(setOrders)
      .catch(() => setOrders([]));
  }, [token]);

  const addToCart = (restaurantId: string, itemId: string) => {
    setCart(previous => ({
      ...previous,
      [`${restaurantId}:${itemId}`]: (previous[`${restaurantId}:${itemId}`] || 0) + 1,
    }));
  };

  const removeFromCart = (restaurantId: string, itemId: string) => {
    setCart(previous => {
      const next = { ...previous };
      const key = `${restaurantId}:${itemId}`;
      if (!next[key]) return previous;
      if (next[key] <= 1) {
        delete next[key];
      } else {
        next[key] = next[key] - 1;
      }
      return next;
    });
  };

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .map(([key, qty]) => {
        const [restaurantId, itemId] = key.split(':');
        const restaurant = restaurants.find(item => item.id === restaurantId);
        const menuItem = restaurant?.menu.find(item => item.id === itemId);
        return menuItem ? { restaurantId, itemId, qty, menuItem } : null;
      })
      .filter(Boolean) as Array<{
      restaurantId: string;
      itemId: string;
      qty: number;
      menuItem: MenuItem;
    }>;
  }, [cart, restaurants]);

  const cartTotal = cartItems.reduce((sum, item) => sum + item.menuItem.price * item.qty, 0);

  const handleLogin = async (email: string, password: string) => {
    const payload = await apiFetch<{ user: User; accessToken: string; refreshToken: string }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    );

    localStorage.setItem('foodapp_token', payload.accessToken);
    localStorage.setItem('foodapp_user', JSON.stringify(payload.user));
    setToken(payload.accessToken);
    setUser(payload.user);
    navigate('/restaurants');
  };

  const handleCheckout = async () => {
    if (!token || cartItems.length === 0) return;

    const restaurantId = cartItems[0].restaurantId;
    const items = cartItems.map(item => ({
      menuItemId: item.itemId,
      quantity: item.qty,
      unitPrice: item.menuItem.price,
    }));

    const order = await apiFetch<Order>(
      '/api/orders',
      {
        method: 'POST',
        body: JSON.stringify({ restaurantId, items }),
      },
      token
    );

    setOrders(previous => [order, ...previous]);
    setCart({});
    navigate('/orders');
  };

  const handleCheckoutFromPage = async (deliveryData: DeliveryInfo) => {
    if (!token || cartItems.length === 0) return;

    const restaurantId = cartItems[0].restaurantId;
    const items = cartItems.map(item => ({
      menuItemId: item.itemId,
      quantity: item.qty,
      unitPrice: item.menuItem.price,
    }));

    const order = await apiFetch<Order>(
      '/api/orders',
      {
        method: 'POST',
        body: JSON.stringify({ restaurantId, items }),
      },
      token
    );

    setOrders(previous => [order, ...previous]);
    setCart({});
    setSelectedRestaurantId(null);
    setDeliveryInfo({ address: '', city: '', zipCode: '', phone: '', notes: '' });
    navigate('/order-confirmation');
  };

  const handleLogout = () => {
    localStorage.removeItem('foodapp_token');
    localStorage.removeItem('foodapp_user');
    setToken(null);
    setUser(null);
    setCart({});
    navigate('/');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          FoodApp
        </Link>
        <nav>
          <Link to="/restaurants">Restaurants</Link>
          <Link to="/orders">Orders</Link>
          {user && <Link to="/profile">Profile</Link>}
          {user ? (
            <button onClick={handleLogout}>Logout ({user.fullName})</button>
          ) : (
            <Link to="/login">Login</Link>
          )}
        </nav>
      </header>

      <main className="content-shell">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
          <Route
            path="/restaurants"
            element={
              <RestaurantsPage
                restaurants={restaurants}
                cart={cart}
                onSelectRestaurant={id => {
                  setSelectedRestaurantId(id);
                  navigate(`/restaurant/${id}`);
                }}
                token={token}
              />
            }
          />
          <Route
            path="/restaurant/:restaurantId"
            element={
              <RestaurantDetailPage
                restaurants={restaurants}
                cart={cart}
                addToCart={addToCart}
                removeFromCart={removeFromCart}
                selectedRestaurantId={selectedRestaurantId}
                setSelectedRestaurantId={setSelectedRestaurantId}
              />
            }
          />
          <Route
            path="/checkout"
            element={
              token ? (
                <CheckoutPage
                  cartItems={cartItems}
                  cartTotal={cartTotal}
                  restaurants={restaurants}
                  deliveryInfo={deliveryInfo}
                  setDeliveryInfo={setDeliveryInfo}
                  onCheckout={handleCheckoutFromPage}
                />
              ) : (
                <div className="auth-prompt">
                  <h2>Please login to continue</h2>
                  <Link to="/login">Go to Login</Link>
                </div>
              )
            }
          />
          <Route path="/order-confirmation" element={<OrderConfirmationPage />} />
          <Route path="/orders" element={<OrdersPage orders={orders} />} />
          <Route
            path="/profile"
            element={
              token && user ? (
                <ProfilePage user={user} onLogout={handleLogout} />
              ) : (
                <div className="auth-prompt">
                  <h2>Please login</h2>
                  <Link to="/login">Go to Login</Link>
                </div>
              )
            }
          />
        </Routes>
      </main>
    </div>
  );
}

function HomePage() {
  return (
    <div className="hero-section">
      <div className="hero-copy">
        <span className="eyebrow">Fresh • Fast • Delicious</span>
        <h1>Your favorite meals, delivered fast.</h1>
        <p>
          Explore top local restaurants, add dishes to your cart, and place a secure order in
          minutes.
        </p>
        <div className="cta-row">
          <Link to="/restaurants" className="primary-btn">
            Start ordering
          </Link>
          <Link to="/login" className="secondary-btn">
            Login
          </Link>
        </div>
      </div>
      <div className="hero-panel">
        <div className="mini-card">4.8★ Local favorites</div>
        <div className="mini-card">25 min average delivery</div>
        <div className="mini-card">Secure checkout</div>
      </div>
    </div>
  );
}

function LoginPage({ onLogin }: { onLogin: (email: string, password: string) => Promise<void> }) {
  const [email, setEmail] = useState('customer@example.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const submit = async () => {
    setError('');
    try {
      await onLogin(email, password);
      navigate('/restaurants');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  return (
    <div className="auth-card">
      <h2>Welcome back</h2>
      <label>
        Email
        <input value={email} onChange={e => setEmail(e.target.value)} />
      </label>
      <label>
        Password
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} />
      </label>
      {error && <p className="error-text">{error}</p>}
      <button onClick={submit}>Login</button>
    </div>
  );
}

function RestaurantsPage({
  restaurants,
  cart,
  onSelectRestaurant,
  token,
}: {
  restaurants: Restaurant[];
  cart: Record<string, number>;
  onSelectRestaurant: (id: string) => void;
  token: string | null;
}) {
  const itemCountByRestaurant = (restaurantId: string) => {
    return Object.entries(cart)
      .filter(([key]) => key.startsWith(`${restaurantId}:`))
      .reduce((sum, [, qty]) => sum + qty, 0);
  };

  return (
    <div className="restaurants-container">
      <h2>All Restaurants</h2>
      <div className="restaurants-grid">
        {restaurants.map(restaurant => (
          <div
            key={restaurant.id}
            className="restaurant-card"
            onClick={() => onSelectRestaurant(restaurant.id)}
          >
            <div className="restaurant-card-content">
              <div className="restaurant-info">
                <h3>{restaurant.name}</h3>
                <p className="cuisine">{restaurant.cuisine}</p>
                <div className="restaurant-meta">
                  <span className="rating">{restaurant.rating}★</span>
                  <span className="delivery-time">{restaurant.deliveryTime} min</span>
                  <span className={`status ${restaurant.isOpen ? 'open' : 'closed'}`}>
                    {restaurant.isOpen ? 'Open' : 'Closed'}
                  </span>
                </div>
              </div>
              {itemCountByRestaurant(restaurant.id) > 0 && (
                <div className="cart-badge">{itemCountByRestaurant(restaurant.id)} items</div>
              )}
              <button className="view-menu-btn">View Menu →</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RestaurantDetailPage({
  restaurants,
  cart,
  addToCart,
  removeFromCart,
  selectedRestaurantId,
  setSelectedRestaurantId,
}: {
  restaurants: Restaurant[];
  cart: Record<string, number>;
  addToCart: (restaurantId: string, itemId: string) => void;
  removeFromCart: (restaurantId: string, itemId: string) => void;
  selectedRestaurantId: string | null;
  setSelectedRestaurantId: (id: string | null) => void;
}) {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const restaurant = restaurants.find(r => r.id === restaurantId);
  const navigate = useNavigate();

  if (!restaurant) {
    return (
      <div className="error-container">
        <h2>Restaurant not found</h2>
        <Link to="/restaurants">Back to Restaurants</Link>
      </div>
    );
  }

  const restaurantItems = Object.entries(cart)
    .filter(([key]) => key.startsWith(`${restaurant.id}:`))
    .reduce((sum, [, qty]) => sum + qty, 0);

  const groupedByCategory = restaurant.menu.reduce(
    (acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    },
    {} as Record<string, MenuItem[]>
  );

  return (
    <div className="restaurant-detail">
      <button className="back-btn" onClick={() => navigate('/restaurants')}>← Back</button>

      <div className="restaurant-header-detail">
        <div>
          <h1>{restaurant.name}</h1>
          <p className="cuisine-detail">{restaurant.cuisine} Cuisine</p>
          <div className="header-stats">
            <span className="rating-badge">{restaurant.rating}★ {restaurant.rating > 4.5 ? 'Excellent' : 'Good'}</span>
            <span className="delivery-badge">🚗 {restaurant.deliveryTime} min delivery</span>
            <span className={`status-badge ${restaurant.isOpen ? 'open' : 'closed'}`}>
              {restaurant.isOpen ? '✓ Open Now' : '✗ Closed'}
            </span>
          </div>
        </div>
      </div>

      <div className="detail-layout">
        <div className="menu-section">
          <h2>Menu</h2>
          {Object.entries(groupedByCategory).map(([category, items]) => (
            <div key={category} className="category-group">
              <h3 className="category-header">{category}</h3>
              <div className="items-list">
                {items.map(item => (
                  <div key={item.id} className="menu-item-detail">
                    <div className="item-info">
                      <h4>{item.name}</h4>
                      <p className="item-description">{item.description}</p>
                      <span className="item-price">${item.price.toFixed(2)}</span>
                    </div>
                    <div className="item-controls">
                      {(cart[`${restaurant.id}:${item.id}`] || 0) > 0 ? (
                        <div className="qty-display">
                          <button
                            className="qty-btn minus"
                            onClick={() => removeFromCart(restaurant.id, item.id)}
                          >
                            −
                          </button>
                          <span className="qty-value">{cart[`${restaurant.id}:${item.id}`]}</span>
                          <button
                            className="qty-btn plus"
                            onClick={() => addToCart(restaurant.id, item.id)}
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          className="add-btn"
                          onClick={() => addToCart(restaurant.id, item.id)}
                        >
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <aside className="detail-cart-panel">
          <h3>Order Summary</h3>
          {restaurantItems === 0 ? (
            <p className="empty-cart">No items selected</p>
          ) : (
            <>
              <div className="cart-items-detail">
                {Object.entries(cart)
                  .filter(([key]) => key.startsWith(`${restaurant.id}:`))
                  .map(([key, qty]) => {
                    const [, itemId] = key.split(':');
                    const item = restaurant.menu.find(m => m.id === itemId);
                    if (!item) return null;
                    return (
                      <div key={key} className="cart-item-row">
                        <div>
                          <p>{item.name}</p>
                          <small>×{qty}</small>
                        </div>
                        <strong>${(item.price * qty).toFixed(2)}</strong>
                      </div>
                    );
                  })}
              </div>
              <div className="cart-summary">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>
                    $
                    {Object.entries(cart)
                      .filter(([key]) => key.startsWith(`${restaurant.id}:`))
                      .reduce((sum, [key, qty]) => {
                        const [, itemId] = key.split(':');
                        const item = restaurant.menu.find(m => m.id === itemId);
                        return sum + (item ? item.price * qty : 0);
                      }, 0)
                      .toFixed(2)}
                  </span>
                </div>
                <div className="summary-row">
                  <span>Delivery Fee</span>
                  <span>$2.50</span>
                </div>
                <div className="summary-row total">
                  <span>Total</span>
                  <strong>
                    $
                    {(
                      Object.entries(cart)
                        .filter(([key]) => key.startsWith(`${restaurant.id}:`))
                        .reduce((sum, [key, qty]) => {
                          const [, itemId] = key.split(':');
                          const item = restaurant.menu.find(m => m.id === itemId);
                          return sum + (item ? item.price * qty : 0);
                        }, 0) + 2.5
                    ).toFixed(2)}
                  </strong>
                </div>
              </div>
              <button
                className="checkout-btn"
                onClick={() => navigate('/checkout')}
              >
                Proceed to Checkout
              </button>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function CheckoutPage({
  cartItems,
  cartTotal,
  restaurants,
  deliveryInfo,
  setDeliveryInfo,
  onCheckout,
}: {
  cartItems: Array<{ restaurantId: string; itemId: string; qty: number; menuItem: MenuItem }>;
  cartTotal: number;
  restaurants: Restaurant[];
  deliveryInfo: DeliveryInfo;
  setDeliveryInfo: (info: DeliveryInfo) => void;
  onCheckout: (info: DeliveryInfo) => Promise<void>;
}) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const restaurant = restaurants.find(r => r.id === cartItems[0]?.restaurantId);

  if (cartItems.length === 0) {
    return (
      <div className="empty-cart-container">
        <h2>Your cart is empty</h2>
        <Link to="/restaurants">Continue Shopping</Link>
      </div>
    );
  }

  const subtotal = cartTotal;
  const deliveryFee = 2.5;
  const total = subtotal + deliveryFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!deliveryInfo.address || !deliveryInfo.city || !deliveryInfo.zipCode || !deliveryInfo.phone) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      await onCheckout(deliveryInfo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
      setLoading(false);
    }
  };

  return (
    <div className="checkout-page">
      <button className="back-btn" onClick={() => navigate('/restaurant/' + restaurant?.id)}>
        ← Back to Menu
      </button>

      <div className="checkout-container">
        <div className="checkout-form-section">
          <h1>Delivery Details</h1>

          <form onSubmit={handleSubmit} className="checkout-form">
            <div className="form-group">
              <label htmlFor="address">Street Address *</label>
              <input
                id="address"
                type="text"
                value={deliveryInfo.address}
                onChange={e => setDeliveryInfo({ ...deliveryInfo, address: e.target.value })}
                placeholder="123 Main St"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="city">City *</label>
                <input
                  id="city"
                  type="text"
                  value={deliveryInfo.city}
                  onChange={e => setDeliveryInfo({ ...deliveryInfo, city: e.target.value })}
                  placeholder="San Francisco"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="zip">ZIP Code *</label>
                <input
                  id="zip"
                  type="text"
                  value={deliveryInfo.zipCode}
                  onChange={e => setDeliveryInfo({ ...deliveryInfo, zipCode: e.target.value })}
                  placeholder="94102"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone Number *</label>
              <input
                id="phone"
                type="tel"
                value={deliveryInfo.phone}
                onChange={e => setDeliveryInfo({ ...deliveryInfo, phone: e.target.value })}
                placeholder="(555) 123-4567"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="notes">Delivery Notes (Optional)</label>
              <textarea
                id="notes"
                value={deliveryInfo.notes}
                onChange={e => setDeliveryInfo({ ...deliveryInfo, notes: e.target.value })}
                placeholder="E.g., Ring doorbell, leave at door, etc."
                rows={3}
              />
            </div>

            {error && <p className="error-message">{error}</p>}

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? 'Processing...' : 'Complete Order'}
            </button>
          </form>
        </div>

        <aside className="checkout-summary-section">
          <h2>Order Review</h2>

          <div className="restaurant-summary">
            <h3>{restaurant?.name}</h3>
            <p>{restaurant?.cuisine}</p>
          </div>

          <div className="order-items">
            {cartItems.map((item) => (
              <div key={`${item.restaurantId}:${item.itemId}`} className="summary-item">
                <div>
                  <p className="item-name">{item.menuItem.name}</p>
                  <small>Qty: {item.qty}</small>
                </div>
                <strong>${(item.menuItem.price * item.qty).toFixed(2)}</strong>
              </div>
            ))}
          </div>

          <div className="order-totals">
            <div className="total-row">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="total-row">
              <span>Delivery</span>
              <span>${deliveryFee.toFixed(2)}</span>
            </div>
            <div className="total-row final">
              <strong>Total</strong>
              <strong>${total.toFixed(2)}</strong>
            </div>
          </div>

          <p className="info-text">
            ✓ Secure payment processing
            <br />✓ Order tracking available
            <br />✓ 30-day money back guarantee
          </p>
        </aside>
      </div>
    </div>
  );
}

function OrderConfirmationPage() {
  const navigate = useNavigate();

  return (
    <div className="confirmation-page">
      <div className="confirmation-card">
        <div className="confirmation-icon">✓</div>
        <h1>Order Confirmed!</h1>
        <p>Thank you for your order. We're preparing your food!</p>
        <p className="confirmation-message">
          You'll receive a notification when your order is ready for delivery.
        </p>
        <div className="confirmation-actions">
          <button onClick={() => navigate('/orders')} className="primary-btn">
            Track Your Order
          </button>
          <button onClick={() => navigate('/restaurants')} className="secondary-btn">
            Order Again
          </button>
        </div>
      </div>
    </div>
  );
}

function ProfilePage({ user, onLogout }: { user: User; onLogout: () => void }) {
  const navigate = useNavigate();

  return (
    <div className="profile-page">
      <div className="profile-container">
        <h1>My Profile</h1>

        <div className="profile-card">
          <h2>Account Information</h2>
          <div className="profile-info">
            <div className="info-row">
              <label>Full Name</label>
              <p>{user.fullName}</p>
            </div>
            <div className="info-row">
              <label>Email</label>
              <p>{user.email}</p>
            </div>
            <div className="info-row">
              <label>Account Type</label>
              <p>{user.role.charAt(0).toUpperCase() + user.role.slice(1)}</p>
            </div>
          </div>
        </div>

        <div className="quick-actions">
          <div className="action-card">
            <h3>Orders</h3>
            <p>Track and manage your orders</p>
            <button onClick={() => navigate('/orders')} className="action-btn">
              View Orders →
            </button>
          </div>

          <div className="action-card">
            <h3>Restaurants</h3>
            <p>Browse and order from restaurants</p>
            <button onClick={() => navigate('/restaurants')} className="action-btn">
              Browse Restaurants →
            </button>
          </div>
        </div>

        <div className="profile-settings">
          <h2>Settings</h2>
          <button className="logout-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}


    <div className="orders-panel">
      <h2>Your orders</h2>
      {orders.length === 0 ? (
        <p>No orders yet.</p>
      ) : (
        orders.map(order => (
          <div key={order.id} className="order-card">
            <div className="order-header">
              <strong>Order #{order.id}</strong>
              <span>{order.status}</span>
            </div>
            <p>Total: ${order.total.toFixed(2)}</p>
            <small>{new Date(order.createdAt).toLocaleString()}</small>
          </div>
        ))
      )}
    </div>
  );
}

export default function App() {
  return <AppShell />;
}

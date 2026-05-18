import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  DollarSign,
  LayoutDashboard,
  ListChecks,
  LoaderCircle,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings2,
  ShoppingCart,
  Tag,
  Trash2,
  Upload,
  UserCog,
  Users,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { Button } from '../components/ui/Button';
import {
  adminPaths,
  clearAdminSession,
  extractListPayload,
  getAdminSession,
  loginAdmin,
  logoutAdmin,
  requestWithFallback,
} from '../lib/admin';
import {
  AdminAlert,
  AdminCategory,
  AdminCoupon,
  AdminKpis,
  AdminOrder,
  AdminProduct,
  AdminRecentOrder,
  AdminRevenuePoint,
  AdminSalesCategory,
  AdminSession,
  AdminUser,
} from '../types/admin';
import { cn } from '../lib/utils';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

type AdminSection = 'dashboard' | 'products' | 'categories' | 'orders' | 'clients' | 'coupons';

interface ProductFormState {
  id: string | null;
  name: string;
  category: string;
  description: string;
  composition: string;
  care_instructions: string;
  base_price: string;
  sale_price: string;
  gender: string;
  tags: string;
  status: string;
  is_featured: boolean;
  is_new_drop: boolean;
  is_trending: boolean;
  images: File[];
}

interface BulkProductFormState extends ProductFormState {
  clientId: string;
}

interface CategoryFormState {
  id: string | null;
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  image: File | null;
}

interface CouponFormState {
  id: string | null;
  code: string;
  type: string;
  value: string;
  min_order_amount: string;
  max_uses: string;
  valid_from: string;
  valid_until: string;
  is_active: boolean;
}

const NAV_ITEMS: Array<{ id: AdminSection; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'products', label: 'Produits', icon: Package },
  { id: 'categories', label: 'Catégories', icon: Settings2 },
  { id: 'orders', label: 'Commandes', icon: ShoppingCart },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'coupons', label: 'Coupons', icon: Tag },
];

const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

const PRODUCT_FORM_INITIAL: ProductFormState = {
  id: null,
  name: '',
  category: '',
  description: '',
  composition: '',
  care_instructions: '',
  base_price: '',
  sale_price: '',
  gender: 'unisex',
  tags: '',
  status: 'active',
  is_featured: false,
  is_new_drop: false,
  is_trending: false,
  images: [],
};

const createClientId = () => `product-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const createEmptyProductForm = (): ProductFormState => ({
  ...PRODUCT_FORM_INITIAL,
  images: [],
});

const createBulkProductForm = (): BulkProductFormState => ({
  clientId: createClientId(),
  ...createEmptyProductForm(),
});

const CATEGORY_FORM_INITIAL: CategoryFormState = {
  id: null,
  name: '',
  slug: '',
  description: '',
  is_active: true,
  image: null,
};

const COUPON_FORM_INITIAL: CouponFormState = {
  id: null,
  code: '',
  type: 'percentage',
  value: '',
  min_order_amount: '0',
  max_uses: '1',
  valid_from: '',
  valid_until: '',
  is_active: true,
};

const inputClassName =
  'w-full border border-white/10 bg-[#111111] px-4 py-3 text-sm text-white outline-none transition-colors focus:border-gold';

const labelClassName = 'text-[10px] font-bold uppercase tracking-[0.25em] text-white/45';

const sectionPanelClassName = 'border border-white/10 bg-concrete/80 backdrop-blur-sm';

const formatCurrency = (value: number | string | null | undefined) => {
  const numericValue = typeof value === 'string' ? Number(value) : value || 0;
  return `${numericValue.toLocaleString()} FCFA`;
};

const formatDateTime = (value?: string | null) => {
  if (!value) return '-';
  return new Date(value).toLocaleString('fr-FR');
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const AdminDashboard = () => {
  const [section, setSection] = useState<AdminSection>('dashboard');
  const [session, setSession] = useState<AdminSession | null>(() => getAdminSession());
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [globalError, setGlobalError] = useState('');
  const [search, setSearch] = useState('');
  const [loginForm, setLoginForm] = useState({ email: 'admin@chivasking.com', password: 'Admin1234!' });

  const [kpis, setKpis] = useState<AdminKpis | null>(null);
  const [revenue, setRevenue] = useState<AdminRevenuePoint[]>([]);
  const [salesByCategory, setSalesByCategory] = useState<AdminSalesCategory[]>([]);
  const [recentOrders, setRecentOrders] = useState<AdminRecentOrder[]>([]);
  const [alerts, setAlerts] = useState<AdminAlert[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);

  const [productForm, setProductForm] = useState<ProductFormState>(createEmptyProductForm);
  const [bulkProductForms, setBulkProductForms] = useState<BulkProductFormState[]>(() => [createBulkProductForm()]);
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>(CATEGORY_FORM_INITIAL);
  const [couponForm, setCouponForm] = useState<CouponFormState>(COUPON_FORM_INITIAL);
  const productImagesInputRef = useRef<HTMLInputElement | null>(null);

  const isAuthenticated = !!session?.access;

  const loadAdminData = async () => {
    if (!isAuthenticated) return;

    setAdminLoading(true);
    setGlobalError('');

    const [
      kpisResult,
      revenueResult,
      salesByCategoryResult,
      recentOrdersResult,
      alertsResult,
      productsResult,
      lowStockResult,
      categoriesResult,
      ordersResult,
      usersResult,
      couponsResult,
    ] = await Promise.allSettled([
      requestWithFallback<AdminKpis>({ candidates: adminPaths.dashboard.kpis }),
      requestWithFallback<AdminRevenuePoint[]>({ candidates: adminPaths.dashboard.revenue, params: { period: 'weekly' } }),
      requestWithFallback<AdminSalesCategory[]>({ candidates: adminPaths.dashboard.salesByCategory }),
      requestWithFallback<AdminRecentOrder[]>({ candidates: adminPaths.dashboard.recentOrders, params: { limit: 6 } }),
      requestWithFallback<AdminAlert[]>({ candidates: adminPaths.dashboard.alerts }),
      requestWithFallback<AdminProduct[]>({ candidates: adminPaths.products.list }),
      requestWithFallback<AdminProduct[]>({ candidates: adminPaths.products.lowStock }),
      requestWithFallback<AdminCategory[]>({ candidates: adminPaths.categories.list }),
      requestWithFallback<AdminOrder[]>({ candidates: adminPaths.orders.list }),
      requestWithFallback<AdminUser[]>({ candidates: adminPaths.users.list }),
      requestWithFallback<AdminCoupon[]>({ candidates: adminPaths.coupons.list }),
    ]);

    if (kpisResult.status === 'fulfilled') setKpis(kpisResult.value);
    if (revenueResult.status === 'fulfilled') setRevenue(extractListPayload<AdminRevenuePoint>(revenueResult.value));
    if (salesByCategoryResult.status === 'fulfilled') setSalesByCategory(extractListPayload<AdminSalesCategory>(salesByCategoryResult.value));
    if (recentOrdersResult.status === 'fulfilled') setRecentOrders(extractListPayload<AdminRecentOrder>(recentOrdersResult.value));
    if (alertsResult.status === 'fulfilled') setAlerts(extractListPayload<AdminAlert>(alertsResult.value));
    if (productsResult.status === 'fulfilled') setProducts(extractListPayload<AdminProduct>(productsResult.value));
    if (lowStockResult.status === 'fulfilled') setLowStockProducts(extractListPayload<AdminProduct>(lowStockResult.value));
    if (categoriesResult.status === 'fulfilled') setCategories(extractListPayload<AdminCategory>(categoriesResult.value));
    if (ordersResult.status === 'fulfilled') setOrders(extractListPayload<AdminOrder>(ordersResult.value));
    if (usersResult.status === 'fulfilled') setUsers(extractListPayload<AdminUser>(usersResult.value));
    if (couponsResult.status === 'fulfilled') setCoupons(extractListPayload<AdminCoupon>(couponsResult.value));

    const failures = [
      kpisResult,
      revenueResult,
      salesByCategoryResult,
      recentOrdersResult,
      alertsResult,
      productsResult,
      lowStockResult,
      categoriesResult,
      ordersResult,
      usersResult,
      couponsResult,
    ].filter((result) => result.status === 'rejected');

    const hasUnauthorizedFailure = failures.some((result) => {
      if (result.status !== 'rejected') return false;
      const statusCode = (result.reason as { response?: { status?: number } })?.response?.status;
      return statusCode === 401;
    });

    if (hasUnauthorizedFailure) {
      clearAdminSession();
      setSession(null);
      setAuthError('Session expirée. Merci de vous reconnecter.');
      setAdminLoading(false);
      return;
    }

    if (failures.length > 0) {
      setGlobalError("Certaines sections admin n'ont pas pu être chargées. Le reste de l'interface reste utilisable.");
    }

    setAdminLoading(false);
  };

  useEffect(() => {
    if (isAuthenticated) {
      void loadAdminData();
    }
  }, [isAuthenticated]);

  const revenueChartData = useMemo(
    () => ({
      labels: revenue.map((point) => point.label),
      datasets: [
        {
          label: 'Chiffre d’affaires',
          data: revenue.map((point) => point.revenue),
          fill: true,
          backgroundColor: 'rgba(255, 215, 0, 0.15)',
          borderColor: '#FFD700',
          tension: 0.35,
        },
      ],
    }),
    [revenue]
  );

  const categoryChartData = useMemo(
    () => ({
      labels: salesByCategory.map((entry) => entry.category),
      datasets: [
        {
          label: 'CA par catégorie',
          data: salesByCategory.map((entry) => entry.total),
          backgroundColor: ['#FFD700', '#FFFFFF', '#7B2FFF', '#3B82F6', '#EF4444'],
        },
      ],
    }),
    [salesByCategory]
  );

  const productImagePreviews = useMemo(
    () =>
      productForm.images.map((file) => ({
        key: `${file.name}-${file.lastModified}-${file.size}`,
        name: file.name,
        url: URL.createObjectURL(file),
      })),
    [productForm.images]
  );

  const bulkProductImagePreviews = useMemo(
    () =>
      bulkProductForms.map((product) => ({
        clientId: product.clientId,
        images: product.images.map((file) => ({
          key: `${file.name}-${file.lastModified}-${file.size}`,
          name: file.name,
          url: URL.createObjectURL(file),
        })),
      })),
    [bulkProductForms]
  );

  useEffect(() => {
    return () => {
      productImagePreviews.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [productImagePreviews]);

  useEffect(() => {
    return () => {
      bulkProductImagePreviews.forEach((product) => {
        product.images.forEach((preview) => URL.revokeObjectURL(preview.url));
      });
    };
  }, [bulkProductImagePreviews]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: {
        grid: { color: 'rgba(255,255,255,0.06)' },
        ticks: { color: 'rgba(255,255,255,0.45)' },
      },
      x: {
        grid: { display: false },
        ticks: { color: 'rgba(255,255,255,0.45)' },
      },
    },
  };

  const filteredProducts = products.filter((product) =>
    [product.name, product.slug, product.status].join(' ').toLowerCase().includes(search.toLowerCase())
  );
  const filteredCategories = categories.filter((category) =>
    [category.name, category.slug].join(' ').toLowerCase().includes(search.toLowerCase())
  );
  const filteredOrders = orders.filter((order) =>
    [order.order_number, order.user_email, order.status].join(' ').toLowerCase().includes(search.toLowerCase())
  );
  const filteredUsers = users.filter((user) =>
    [user.email, user.username, user.full_name || `${user.first_name} ${user.last_name}`].join(' ').toLowerCase().includes(search.toLowerCase())
  );
  const filteredCoupons = coupons.filter((coupon) =>
    [coupon.code, coupon.type].join(' ').toLowerCase().includes(search.toLowerCase())
  );

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    try {
      const nextSession = await loginAdmin(loginForm.email, loginForm.password);
      setSession(nextSession);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Connexion admin impossible.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    setActionLoading('logout');
    await logoutAdmin();
    setSession(null);
    setActionLoading('');
  };

  const refreshAdmin = async () => {
    setActionLoading('refresh');
    await loadAdminData();
    setActionLoading('');
  };

  const uploadProductImages = async (productId: string, files: File[]) => {
    if (!files.length) return;

    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));

    await requestWithFallback({
      method: 'post',
      candidates: adminPaths.products.images(productId),
      data: formData,
    });
  };

  const buildProductPayload = (form: ProductFormState) => ({
    name: form.name,
    category: form.category,
    description: form.description,
    composition: form.composition,
    care_instructions: form.care_instructions,
    base_price: Number(form.base_price || 0),
    sale_price: form.sale_price ? Number(form.sale_price) : null,
    gender: form.gender,
    tags: form.tags,
    is_featured: form.is_featured,
    is_new_drop: form.is_new_drop,
    is_trending: form.is_trending,
    status: form.status,
  });

  const persistProduct = async (form: ProductFormState) => {
    const payload = buildProductPayload(form);

    const savedProduct = form.id
      ? await requestWithFallback<AdminProduct>({
          method: 'patch',
          candidates: adminPaths.products.detail(form.id),
          data: payload,
        })
      : await requestWithFallback<AdminProduct>({
          method: 'post',
          candidates: adminPaths.products.list,
          data: payload,
        });

    await uploadProductImages(savedProduct.id, form.images);
    return savedProduct;
  };

  const resetProductForm = () => {
    setProductForm(createEmptyProductForm());
    if (productImagesInputRef.current) {
      productImagesInputRef.current.value = '';
    }
  };

  const resetBulkProductForms = () => {
    setBulkProductForms([createBulkProductForm()]);
  };

  const addBulkProductForm = () => {
    setBulkProductForms((current) => [...current, createBulkProductForm()]);
  };

  const updateBulkProductForm = (clientId: string, updates: Partial<ProductFormState>) => {
    setBulkProductForms((current) =>
      current.map((product) => (product.clientId === clientId ? { ...product, ...updates } : product))
    );
  };

  const removeBulkProductForm = (clientId: string) => {
    setBulkProductForms((current) => {
      if (current.length === 1) {
        return [createBulkProductForm()];
      }
      return current.filter((product) => product.clientId !== clientId);
    });
  };

  const handleProductImagesSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextFiles: File[] = Array.from(event.target.files || []);
    if (!nextFiles.length) return;

    setProductForm((current) => {
      const existingKeys = new Set(current.images.map((file) => `${file.name}-${file.lastModified}-${file.size}`));
      const uniqueFiles = nextFiles.filter((file) => !existingKeys.has(`${file.name}-${file.lastModified}-${file.size}`));
      return {
        ...current,
        images: [...current.images, ...uniqueFiles],
      };
    });

    event.target.value = '';
  };

  const removeSelectedProductImage = (imageKey: string) => {
    setProductForm((current) => ({
      ...current,
      images: current.images.filter((file) => `${file.name}-${file.lastModified}-${file.size}` !== imageKey),
    }));
  };

  const handleBulkProductImagesSelection = (clientId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    const nextFiles: File[] = Array.from(event.target.files || []);
    if (!nextFiles.length) return;

    setBulkProductForms((current) =>
      current.map((product) => {
        if (product.clientId !== clientId) return product;

        const existingKeys = new Set(product.images.map((file) => `${file.name}-${file.lastModified}-${file.size}`));
        const uniqueFiles = nextFiles.filter((file) => !existingKeys.has(`${file.name}-${file.lastModified}-${file.size}`));

        return {
          ...product,
          images: [...product.images, ...uniqueFiles],
        };
      })
    );

    event.target.value = '';
  };

  const removeSelectedBulkProductImage = (clientId: string, imageKey: string) => {
    setBulkProductForms((current) =>
      current.map((product) =>
        product.clientId === clientId
          ? {
              ...product,
              images: product.images.filter((file) => `${file.name}-${file.lastModified}-${file.size}` !== imageKey),
            }
          : product
      )
    );
  };

  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionLoading('product');
    setGlobalError('');

    try {
      await persistProduct(productForm);
      resetProductForm();
      await loadAdminData();
    } catch (error) {
      setGlobalError(error instanceof Error ? error.message : 'Impossible de sauvegarder le produit.');
    } finally {
      setActionLoading('');
    }
  };

  const saveBulkProducts = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionLoading('bulk-products');
    setGlobalError('');

    const succeeded: string[] = [];
    const failed: Array<{ clientId: string; name: string; reason: string }> = [];

    for (const draft of bulkProductForms) {
      try {
        await persistProduct(draft);
        succeeded.push(draft.clientId);
      } catch (error) {
        failed.push({
          clientId: draft.clientId,
          name: draft.name || `Produit ${failed.length + succeeded.length + 1}`,
          reason: error instanceof Error ? error.message : 'Erreur inconnue.',
        });
      }
    }

    if (succeeded.length > 0) {
      await loadAdminData();
    }

    if (failed.length === 0) {
      resetBulkProductForms();
    } else {
      const failedIds = new Set(failed.map((entry) => entry.clientId));
      setBulkProductForms((current) => current.filter((product) => failedIds.has(product.clientId)));
      setGlobalError(
        `${succeeded.length} produit(s) créé(s). ${failed.length} échec(s) : ${failed
          .map((entry) => `${entry.name} (${entry.reason})`)
          .join(' | ')}`
      );
    }

    setActionLoading('');
  };

  const editProduct = async (product: AdminProduct) => {
    setProductForm({
      id: product.id,
      name: product.name,
      category: product.category,
      description: '',
      composition: '',
      care_instructions: '',
      base_price: String(product.base_price || ''),
      sale_price: product.sale_price ? String(product.sale_price) : '',
      gender: 'unisex',
      tags: '',
      status: product.status || 'active',
      is_featured: false,
      is_new_drop: false,
      is_trending: false,
      images: [],
    });

    try {
      const detail = await requestWithFallback<Record<string, unknown>>({
        candidates: adminPaths.products.detail(product.id),
      });

      setProductForm((current) => ({
        ...current,
        description: String(detail.description || ''),
        composition: String(detail.composition || ''),
        care_instructions: String(detail.care_instructions || ''),
        gender: String(detail.gender || 'unisex'),
        tags: String(detail.tags || ''),
        is_featured: Boolean(detail.is_featured),
        is_new_drop: Boolean(detail.is_new_drop),
        is_trending: Boolean(detail.is_trending),
      }));
      setSection('products');
    } catch {
      setSection('products');
    }
  };

  const duplicateProduct = async (id: string) => {
    setActionLoading(`duplicate-${id}`);
    try {
      await requestWithFallback({
        method: 'post',
        candidates: adminPaths.products.duplicate(id),
      });
      await loadAdminData();
    } catch (error) {
      setGlobalError(error instanceof Error ? error.message : 'Duplication impossible.');
    } finally {
      setActionLoading('');
    }
  };

  const deleteProduct = async (id: string) => {
    if (!window.confirm('Supprimer ce produit ?')) return;

    setActionLoading(`delete-product-${id}`);
    try {
      await requestWithFallback({
        method: 'delete',
        candidates: adminPaths.products.detail(id),
      });
      if (productForm.id === id) resetProductForm();
      await loadAdminData();
    } catch (error) {
      setGlobalError(error instanceof Error ? error.message : 'Suppression produit impossible.');
    } finally {
      setActionLoading('');
    }
  };

  const saveCategory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionLoading('category');

    try {
      const formData = new FormData();
      formData.append('name', categoryForm.name);
      formData.append('slug', categoryForm.slug || slugify(categoryForm.name));
      formData.append('description', categoryForm.description);
      formData.append('is_active', String(categoryForm.is_active));
      if (categoryForm.image) formData.append('image', categoryForm.image);

      await requestWithFallback({
        method: categoryForm.id ? 'patch' : 'post',
        candidates: categoryForm.id ? adminPaths.categories.detail(categoryForm.id) : adminPaths.categories.list,
        data: formData,
      });

      setCategoryForm(CATEGORY_FORM_INITIAL);
      await loadAdminData();
    } catch (error) {
      setGlobalError(error instanceof Error ? error.message : 'Impossible de sauvegarder la catégorie.');
    } finally {
      setActionLoading('');
    }
  };

  const deleteCategory = async (id: string) => {
    if (!window.confirm('Supprimer cette catégorie ?')) return;

    setActionLoading(`delete-category-${id}`);
    try {
      await requestWithFallback({
        method: 'delete',
        candidates: adminPaths.categories.detail(id),
      });
      if (categoryForm.id === id) setCategoryForm(CATEGORY_FORM_INITIAL);
      await loadAdminData();
    } catch (error) {
      setGlobalError(error instanceof Error ? error.message : 'Suppression catégorie impossible.');
    } finally {
      setActionLoading('');
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    setActionLoading(`order-${orderId}`);
    try {
      await requestWithFallback({
        method: 'patch',
        candidates: adminPaths.orders.status(orderId),
        data: { status, note: `Mis à jour depuis /admin: ${status}` },
      });
      await loadAdminData();
    } catch (error) {
      setGlobalError(error instanceof Error ? error.message : 'Mise à jour commande impossible.');
    } finally {
      setActionLoading('');
    }
  };

  const toggleUserState = async (user: AdminUser, field: 'is_active' | 'is_staff') => {
    setActionLoading(`user-${user.id}-${field}`);
    try {
      await requestWithFallback({
        method: 'patch',
        candidates: adminPaths.users.detail(user.id),
        data: { [field]: !user[field] },
      });
      await loadAdminData();
    } catch (error) {
      setGlobalError(error instanceof Error ? error.message : 'Mise à jour utilisateur impossible.');
    } finally {
      setActionLoading('');
    }
  };

  const saveCoupon = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionLoading('coupon');

    try {
      const payload = {
        code: couponForm.code,
        type: couponForm.type,
        value: Number(couponForm.value || 0),
        min_order_amount: Number(couponForm.min_order_amount || 0),
        max_uses: Number(couponForm.max_uses || 1),
        valid_from: couponForm.valid_from,
        valid_until: couponForm.valid_until,
        is_active: couponForm.is_active,
      };

      await requestWithFallback({
        method: couponForm.id ? 'patch' : 'post',
        candidates: couponForm.id ? adminPaths.coupons.detail(couponForm.id) : adminPaths.coupons.list,
        data: payload,
      });

      setCouponForm(COUPON_FORM_INITIAL);
      await loadAdminData();
    } catch (error) {
      setGlobalError(error instanceof Error ? error.message : 'Sauvegarde coupon impossible.');
    } finally {
      setActionLoading('');
    }
  };

  const deleteCoupon = async (id: string) => {
    if (!window.confirm('Supprimer ce coupon ?')) return;

    setActionLoading(`coupon-delete-${id}`);
    try {
      await requestWithFallback({
        method: 'delete',
        candidates: adminPaths.coupons.detail(id),
      });
      if (couponForm.id === id) setCouponForm(COUPON_FORM_INITIAL);
      await loadAdminData();
    } catch (error) {
      setGlobalError(error instanceof Error ? error.message : 'Suppression coupon impossible.');
    } finally {
      setActionLoading('');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#33200a_0%,#080808_40%)] px-6 py-12">
        <div className="mx-auto grid min-h-[calc(100vh-6rem)] max-w-6xl grid-cols-1 gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col justify-center">
            <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.45em] text-gold">Admin Console</p>
            <h1 className="mb-6 text-6xl leading-none text-white md:text-8xl">Pilote le site depuis une vraie console connectée.</h1>
            <p className="max-w-xl text-base text-white/60">
              Connexion sécurisée administrateur, lecture des KPIs, gestion des produits, clients, catégories, commandes et coupons depuis le backend.
            </p>
          </div>

          <div className={cn(sectionPanelClassName, 'flex items-center p-8 md:p-10')}>
            <form className="w-full space-y-6" onSubmit={handleLogin}>
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.35em] text-white/35">Connexion administrateur</p>
                <h2 className="text-3xl text-white">Accès au back-office</h2>
              </div>

              <div className="space-y-2">
                <label className={labelClassName}>Email</label>
                <input
                  className={inputClassName}
                  type="email"
                  value={loginForm.email}
                  onChange={(event) => setLoginForm((current) => ({ ...current, email: event.target.value }))}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className={labelClassName}>Mot de passe</label>
                <input
                  className={inputClassName}
                  type="password"
                  value={loginForm.password}
                  onChange={(event) => setLoginForm((current) => ({ ...current, password: event.target.value }))}
                  required
                />
              </div>

              {authError && (
                <div className="border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{authError}</div>
              )}

              <Button type="submit" variant="gold" size="lg" className="w-full justify-center" disabled={authLoading}>
                {authLoading ? 'Connexion...' : 'Se connecter en admin'}
              </Button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-deep-black text-white">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[280px_1fr]">
        <aside className="border-r border-white/10 bg-[#0d0d0d] px-5 py-6">
          <div className="mb-8 border-b border-white/10 pb-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.45em] text-gold">Chivasking</p>
            <h1 className="mt-3 text-3xl text-white">Admin HQ</h1>
            <p className="mt-2 text-sm text-white/45">{session?.user.email}</p>
          </div>

          <nav className="space-y-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={cn(
                  'flex w-full items-center gap-3 px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.25em] transition-all',
                  section === item.id ? 'bg-gold text-black' : 'text-white/55 hover:bg-white/5 hover:text-white'
                )}
              >
                <item.icon size={18} />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="mt-8 border-t border-white/10 pt-6">
            <Button
              type="button"
              variant="outline"
              className="w-full justify-center border-red-500/30 text-red-300 hover:bg-red-500/10"
              onClick={handleLogout}
              disabled={actionLoading === 'logout'}
            >
              <LogOut size={16} />
              Déconnexion
            </Button>
          </div>
        </aside>

        <main className="px-5 py-6 md:px-8 lg:px-10">
          <header className="mb-8 flex flex-col gap-4 border-b border-white/10 pb-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.45em] text-white/30">Back-office connecté</p>
              <h2 className="mt-2 text-4xl text-white">
                {NAV_ITEMS.find((item) => item.id === section)?.label}
              </h2>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative min-w-[260px]">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={16} />
                <input
                  className={cn(inputClassName, 'pl-11')}
                  placeholder="Rechercher dans la section..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <Button type="button" variant="outline" onClick={refreshAdmin} disabled={!!actionLoading || adminLoading}>
                <RefreshCw size={16} className={cn(actionLoading === 'refresh' && 'animate-spin')} />
                Actualiser
              </Button>
            </div>
          </header>

          {globalError && (
            <div className="mb-6 flex items-center gap-3 border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
              <AlertCircle size={18} />
              {globalError}
            </div>
          )}

          {adminLoading ? (
            <div className="flex min-h-[50vh] items-center justify-center">
              <LoaderCircle className="animate-spin text-gold" size={38} />
            </div>
          ) : (
            <>
              {section === 'dashboard' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                    {[
                      {
                        label: "Ventes d'aujourd'hui",
                        value: formatCurrency(kpis?.total_sales_today),
                        meta: kpis?.total_sales_today_growth || '+0.0%',
                        icon: DollarSign,
                      },
                      {
                        label: 'Commandes actives',
                        value: String(kpis?.active_orders || 0),
                        meta: 'en cours de traitement',
                        icon: ShoppingCart,
                      },
                      {
                        label: 'Nouveaux clients',
                        value: String(kpis?.new_customers || 0),
                        meta: 'aujourd’hui',
                        icon: Users,
                      },
                      {
                        label: 'Produits actifs',
                        value: String(kpis?.active_products || 0),
                        meta: `${lowStockProducts.length} en alerte stock`,
                        icon: Package,
                      },
                    ].map((card) => (
                      <div key={card.label} className={cn(sectionPanelClassName, 'p-5')}>
                        <div className="mb-4 flex items-center justify-between">
                          <div className="flex h-11 w-11 items-center justify-center bg-black/40 text-gold">
                            <card.icon size={20} />
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/35">{card.meta}</span>
                        </div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/35">{card.label}</p>
                        <h3 className="mt-3 text-3xl text-white">{card.value}</h3>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
                    <section className={cn(sectionPanelClassName, 'p-6')}>
                      <div className="mb-6 flex items-center justify-between">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">Revenus</p>
                          <h3 className="mt-2 text-2xl text-white">Performance hebdomadaire</h3>
                        </div>
                      </div>
                      <div className="h-80">
                        <Line data={revenueChartData} options={chartOptions} />
                      </div>
                    </section>

                    <section className={cn(sectionPanelClassName, 'p-6')}>
                      <div className="mb-6">
                        <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">Catégories</p>
                        <h3 className="mt-2 text-2xl text-white">Poids dans le chiffre</h3>
                      </div>
                      <div className="h-80">
                        <Bar data={categoryChartData} options={chartOptions} />
                      </div>
                    </section>
                  </div>

                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.35fr_0.65fr]">
                    <section className={cn(sectionPanelClassName, 'overflow-hidden p-6')}>
                      <div className="mb-6 flex items-center justify-between">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">Commandes</p>
                          <h3 className="mt-2 text-2xl text-white">Dernières ventes</h3>
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[620px] text-left text-sm">
                          <thead className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/30">
                            <tr className="border-b border-white/10">
                              <th className="pb-3">Commande</th>
                              <th className="pb-3">Client</th>
                              <th className="pb-3">Statut</th>
                              <th className="pb-3">Montant</th>
                              <th className="pb-3">Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {recentOrders.map((order) => (
                              <tr key={order.order_number} className="border-b border-white/5 text-white/75">
                                <td className="py-3 font-bold text-white">{order.order_number}</td>
                                <td className="py-3">{order.customer}</td>
                                <td className="py-3">{order.status}</td>
                                <td className="py-3">{formatCurrency(order.total)}</td>
                                <td className="py-3">{formatDateTime(order.created_at)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>

                    <section className={cn(sectionPanelClassName, 'p-6')}>
                      <div className="mb-6">
                        <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">Alertes</p>
                        <h3 className="mt-2 text-2xl text-white">Surveillance</h3>
                      </div>
                      <div className="space-y-4">
                        {alerts.length === 0 && <p className="text-sm text-white/45">Aucune alerte active.</p>}
                        {alerts.map((alert, index) => (
                          <div key={`${alert.type}-${index}`} className="border border-white/10 bg-black/20 p-4">
                            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-gold">{alert.type}</p>
                            <p className="mt-2 text-sm text-white/75">{alert.message}</p>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                </div>
              )}

              {section === 'products' && (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[520px_1fr]">
                  <div className="space-y-6">
                    <section className={cn(sectionPanelClassName, 'p-6')}>
                      <div className="mb-6 flex items-center justify-between">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">Produit</p>
                          <h3 className="mt-2 text-2xl text-white">{productForm.id ? 'Modifier' : 'Nouveau produit'}</h3>
                        </div>
                        <Button type="button" variant="ghost" onClick={resetProductForm}>
                          <Plus size={16} />
                          Nouveau
                        </Button>
                      </div>

                      <form className="space-y-4" onSubmit={saveProduct}>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-3">
                            <label className={labelClassName}>Images produit</label>
                            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
                              {productForm.images.length} sélectionnée(s)
                            </span>
                          </div>

                          <input
                            ref={productImagesInputRef}
                            className="hidden"
                            type="file"
                            multiple
                            accept="image/*"
                            onChange={handleProductImagesSelection}
                          />

                          <button
                            type="button"
                            onClick={() => productImagesInputRef.current?.click()}
                            className="flex w-full items-center justify-center gap-3 border border-dashed border-gold/40 bg-black/20 px-4 py-6 text-sm text-white/75 transition-colors hover:border-gold hover:text-white"
                          >
                            <Upload size={18} className="text-gold" />
                            Sélectionner plusieurs photos depuis la galerie
                          </button>

                          {productImagePreviews.length > 0 && (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                              {productImagePreviews.map((image, index) => (
                                <div key={image.key} className="overflow-hidden border border-white/10 bg-black/30">
                                  <img src={image.url} alt={image.name} className="h-28 w-full object-cover" />
                                  <div className="space-y-2 p-3">
                                    <p className="truncate text-xs text-white/70">{image.name}</p>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">
                                        Photo {index + 1}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => removeSelectedProductImage(image.key)}
                                        className="text-[10px] font-bold uppercase tracking-[0.2em] text-red-300 transition-colors hover:text-red-200"
                                      >
                                        Retirer
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <label className={labelClassName}>Nom</label>
                          <input className={inputClassName} value={productForm.name} onChange={(e) => setProductForm((c) => ({ ...c, name: e.target.value }))} required />
                        </div>
                        <div className="space-y-2">
                          <label className={labelClassName}>Catégorie</label>
                          <select className={inputClassName} value={productForm.category} onChange={(e) => setProductForm((c) => ({ ...c, category: e.target.value }))} required>
                            <option value="">Sélectionner</option>
                            {categories.map((category) => (
                              <option key={category.id} value={category.id}>{category.name}</option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className={labelClassName}>Prix</label>
                            <input className={inputClassName} type="number" value={productForm.base_price} onChange={(e) => setProductForm((c) => ({ ...c, base_price: e.target.value }))} required />
                          </div>
                          <div className="space-y-2">
                            <label className={labelClassName}>Prix promo</label>
                            <input className={inputClassName} type="number" value={productForm.sale_price} onChange={(e) => setProductForm((c) => ({ ...c, sale_price: e.target.value }))} />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className={labelClassName}>Genre</label>
                            <select className={inputClassName} value={productForm.gender} onChange={(e) => setProductForm((c) => ({ ...c, gender: e.target.value }))}>
                              <option value="male">Homme</option>
                              <option value="female">Femme</option>
                              <option value="unisex">Unisexe</option>
                            </select>
                          </div>
                          <div className="space-y-2">
                            <label className={labelClassName}>Statut</label>
                            <select className={inputClassName} value={productForm.status} onChange={(e) => setProductForm((c) => ({ ...c, status: e.target.value }))}>
                              <option value="active">Active</option>
                              <option value="inactive">Inactive</option>
                              <option value="archived">Archivée</option>
                            </select>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className={labelClassName}>Description</label>
                          <textarea className={cn(inputClassName, 'min-h-[96px]')} value={productForm.description} onChange={(e) => setProductForm((c) => ({ ...c, description: e.target.value }))} required />
                        </div>
                        <div className="space-y-2">
                          <label className={labelClassName}>Composition</label>
                          <textarea className={cn(inputClassName, 'min-h-[70px]')} value={productForm.composition} onChange={(e) => setProductForm((c) => ({ ...c, composition: e.target.value }))} />
                        </div>
                        <div className="space-y-2">
                          <label className={labelClassName}>Entretien</label>
                          <textarea className={cn(inputClassName, 'min-h-[70px]')} value={productForm.care_instructions} onChange={(e) => setProductForm((c) => ({ ...c, care_instructions: e.target.value }))} />
                        </div>
                        <div className="space-y-2">
                          <label className={labelClassName}>Tags</label>
                          <input className={inputClassName} value={productForm.tags} onChange={(e) => setProductForm((c) => ({ ...c, tags: e.target.value }))} placeholder="hoodie, premium, crown" />
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-sm text-white/70">
                          {[
                            ['featured', 'is_featured', 'Mis en avant'],
                            ['new', 'is_new_drop', 'New drop'],
                            ['trend', 'is_trending', 'Trending'],
                          ].map((entry) => {
                            const key = entry[1] as 'is_featured' | 'is_new_drop' | 'is_trending';
                            return (
                              <label key={entry[0]} className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={productForm[key]}
                                  onChange={(e) => setProductForm((c) => ({ ...c, [key]: e.target.checked }))}
                                />
                                {entry[2]}
                              </label>
                            );
                          })}
                        </div>

                        <Button type="submit" variant="gold" className="w-full justify-center" disabled={actionLoading === 'product' || actionLoading === 'bulk-products'}>
                          <Save size={16} />
                          {productForm.id ? 'Mettre à jour' : 'Créer le produit'}
                        </Button>
                      </form>
                    </section>

                    <section className={cn(sectionPanelClassName, 'p-6')}>
                      <div className="mb-6 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">Ajout multiple</p>
                          <h3 className="mt-2 text-2xl text-white">Créer plusieurs produits en une seule fois</h3>
                          <p className="mt-2 text-sm text-white/45">
                            Chaque carte correspond à un produit avec ses propres images, son nom et ses paramètres.
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button type="button" variant="ghost" size="sm" onClick={resetBulkProductForms}>
                            Réinitialiser
                          </Button>
                          <Button type="button" variant="outline" size="sm" onClick={addBulkProductForm}>
                            <Plus size={14} />
                            Ajouter un produit
                          </Button>
                        </div>
                      </div>

                      <form className="space-y-6" onSubmit={saveBulkProducts}>
                        {bulkProductForms.map((draft, index) => {
                          const previews = bulkProductImagePreviews.find((entry) => entry.clientId === draft.clientId)?.images || [];

                          return (
                            <div key={draft.clientId} className="space-y-4 border border-white/10 bg-black/20 p-4">
                              <div className="flex items-center justify-between gap-3">
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-gold">Produit {index + 1}</p>
                                  <p className="mt-1 text-sm text-white/45">{draft.images.length} image(s) sélectionnée(s)</p>
                                </div>
                                <Button type="button" variant="ghost" size="sm" onClick={() => removeBulkProductForm(draft.clientId)}>
                                  <Trash2 size={14} />
                                  Retirer
                                </Button>
                              </div>

                              <div className="space-y-3">
                                <label className={labelClassName}>Images du produit</label>
                                <input
                                  id={`bulk-product-images-${draft.clientId}`}
                                  className="hidden"
                                  type="file"
                                  multiple
                                  accept="image/*"
                                  onChange={(e) => handleBulkProductImagesSelection(draft.clientId, e)}
                                />
                                <label
                                  htmlFor={`bulk-product-images-${draft.clientId}`}
                                  className="flex cursor-pointer items-center justify-center gap-3 border border-dashed border-gold/40 bg-black/20 px-4 py-5 text-sm text-white/75 transition-colors hover:border-gold hover:text-white"
                                >
                                  <Upload size={18} className="text-gold" />
                                  Sélectionner les photos de ce produit
                                </label>

                                {previews.length > 0 && (
                                  <div className="grid grid-cols-2 gap-3">
                                    {previews.map((image, imageIndex) => (
                                      <div key={image.key} className="overflow-hidden border border-white/10 bg-black/30">
                                        <img src={image.url} alt={image.name} className="h-24 w-full object-cover" />
                                        <div className="space-y-2 p-3">
                                          <p className="truncate text-xs text-white/70">{image.name}</p>
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">
                                              Photo {imageIndex + 1}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => removeSelectedBulkProductImage(draft.clientId, image.key)}
                                              className="text-[10px] font-bold uppercase tracking-[0.2em] text-red-300 transition-colors hover:text-red-200"
                                            >
                                              Retirer
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="space-y-2">
                                <label className={labelClassName}>Nom</label>
                                <input
                                  className={inputClassName}
                                  value={draft.name}
                                  onChange={(e) => updateBulkProductForm(draft.clientId, { name: e.target.value })}
                                  required
                                />
                              </div>

                              <div className="space-y-2">
                                <label className={labelClassName}>Catégorie</label>
                                <select
                                  className={inputClassName}
                                  value={draft.category}
                                  onChange={(e) => updateBulkProductForm(draft.clientId, { category: e.target.value })}
                                  required
                                >
                                  <option value="">Sélectionner</option>
                                  {categories.map((category) => (
                                    <option key={category.id} value={category.id}>{category.name}</option>
                                  ))}
                                </select>
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <label className={labelClassName}>Prix</label>
                                  <input
                                    className={inputClassName}
                                    type="number"
                                    value={draft.base_price}
                                    onChange={(e) => updateBulkProductForm(draft.clientId, { base_price: e.target.value })}
                                    required
                                  />
                                </div>
                                <div className="space-y-2">
                                  <label className={labelClassName}>Prix promo</label>
                                  <input
                                    className={inputClassName}
                                    type="number"
                                    value={draft.sale_price}
                                    onChange={(e) => updateBulkProductForm(draft.clientId, { sale_price: e.target.value })}
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <label className={labelClassName}>Genre</label>
                                  <select
                                    className={inputClassName}
                                    value={draft.gender}
                                    onChange={(e) => updateBulkProductForm(draft.clientId, { gender: e.target.value })}
                                  >
                                    <option value="male">Homme</option>
                                    <option value="female">Femme</option>
                                    <option value="unisex">Unisexe</option>
                                  </select>
                                </div>
                                <div className="space-y-2">
                                  <label className={labelClassName}>Statut</label>
                                  <select
                                    className={inputClassName}
                                    value={draft.status}
                                    onChange={(e) => updateBulkProductForm(draft.clientId, { status: e.target.value })}
                                  >
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                    <option value="archived">Archivée</option>
                                  </select>
                                </div>
                              </div>

                              <div className="space-y-2">
                                <label className={labelClassName}>Description</label>
                                <textarea
                                  className={cn(inputClassName, 'min-h-[84px]')}
                                  value={draft.description}
                                  onChange={(e) => updateBulkProductForm(draft.clientId, { description: e.target.value })}
                                  required
                                />
                              </div>

                              <div className="space-y-2">
                                <label className={labelClassName}>Composition</label>
                                <textarea
                                  className={cn(inputClassName, 'min-h-[64px]')}
                                  value={draft.composition}
                                  onChange={(e) => updateBulkProductForm(draft.clientId, { composition: e.target.value })}
                                />
                              </div>

                              <div className="space-y-2">
                                <label className={labelClassName}>Entretien</label>
                                <textarea
                                  className={cn(inputClassName, 'min-h-[64px]')}
                                  value={draft.care_instructions}
                                  onChange={(e) => updateBulkProductForm(draft.clientId, { care_instructions: e.target.value })}
                                />
                              </div>

                              <div className="space-y-2">
                                <label className={labelClassName}>Tags</label>
                                <input
                                  className={inputClassName}
                                  value={draft.tags}
                                  onChange={(e) => updateBulkProductForm(draft.clientId, { tags: e.target.value })}
                                  placeholder="hoodie, premium, crown"
                                />
                              </div>

                              <div className="grid grid-cols-3 gap-3 text-sm text-white/70">
                                {[
                                  ['featured', 'is_featured', 'Mis en avant'],
                                  ['new', 'is_new_drop', 'New drop'],
                                  ['trend', 'is_trending', 'Trending'],
                                ].map((entry) => {
                                  const key = entry[1] as 'is_featured' | 'is_new_drop' | 'is_trending';
                                  return (
                                    <label key={`${draft.clientId}-${entry[0]}`} className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={draft[key]}
                                        onChange={(e) => updateBulkProductForm(draft.clientId, { [key]: e.target.checked })}
                                      />
                                      {entry[2]}
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}

                        <Button type="submit" variant="gold" className="w-full justify-center" disabled={actionLoading === 'bulk-products' || actionLoading === 'product'}>
                          <Save size={16} />
                          Enregistrer tout le lot
                        </Button>
                      </form>
                    </section>
                  </div>

                  <section className={cn(sectionPanelClassName, 'p-6')}>
                    <div className="mb-6 flex items-center justify-between">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">Catalogue</p>
                        <h3 className="mt-2 text-2xl text-white">Produits et stocks</h3>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/30">Alertes stock</p>
                        <p className="mt-2 text-sm text-gold">{lowStockProducts.length} produit(s) sous seuil</p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[820px] text-left text-sm">
                        <thead className="border-b border-white/10 text-[10px] font-bold uppercase tracking-[0.25em] text-white/30">
                          <tr>
                            <th className="pb-3">Nom</th>
                            <th className="pb-3">Slug</th>
                            <th className="pb-3">Prix</th>
                            <th className="pb-3">Statut</th>
                            <th className="pb-3">Stock</th>
                            <th className="pb-3">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredProducts.map((product) => (
                            <tr key={product.id} className="border-b border-white/5 text-white/75">
                              <td className="py-3 font-semibold text-white">{product.name}</td>
                              <td className="py-3">{product.slug}</td>
                              <td className="py-3">{formatCurrency(product.sale_price || product.base_price)}</td>
                              <td className="py-3">{product.status}</td>
                              <td className={cn('py-3', (product.total_stock || 0) < 5 && 'text-amber-300')}>
                                {product.total_stock ?? '-'}
                              </td>
                              <td className="py-3">
                                <div className="flex gap-2">
                                  <Button type="button" variant="ghost" size="sm" onClick={() => editProduct(product)}>Éditer</Button>
                                  <Button type="button" variant="ghost" size="sm" onClick={() => duplicateProduct(product.id)} disabled={actionLoading === `duplicate-${product.id}`}>Dupliquer</Button>
                                  <Button type="button" variant="ghost" size="sm" className="text-red-300 hover:bg-red-500/10" onClick={() => deleteProduct(product.id)}>
                                    <Trash2 size={14} />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}

              {section === 'categories' && (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[420px_1fr]">
                  <section className={cn(sectionPanelClassName, 'p-6')}>
                    <div className="mb-6 flex items-center justify-between">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">Organisation</p>
                        <h3 className="mt-2 text-2xl text-white">{categoryForm.id ? 'Modifier' : 'Nouvelle catégorie'}</h3>
                      </div>
                      <Button type="button" variant="ghost" onClick={() => setCategoryForm(CATEGORY_FORM_INITIAL)}>Réinitialiser</Button>
                    </div>

                    <form className="space-y-4" onSubmit={saveCategory}>
                      <div className="space-y-2">
                        <label className={labelClassName}>Nom</label>
                        <input className={inputClassName} value={categoryForm.name} onChange={(e) => setCategoryForm((c) => ({ ...c, name: e.target.value, slug: slugify(e.target.value) }))} required />
                      </div>
                      <div className="space-y-2">
                        <label className={labelClassName}>Slug</label>
                        <input className={inputClassName} value={categoryForm.slug} onChange={(e) => setCategoryForm((c) => ({ ...c, slug: e.target.value }))} required />
                      </div>
                      <div className="space-y-2">
                        <label className={labelClassName}>Description</label>
                        <textarea className={cn(inputClassName, 'min-h-[96px]')} value={categoryForm.description} onChange={(e) => setCategoryForm((c) => ({ ...c, description: e.target.value }))} />
                      </div>
                      <div className="space-y-2">
                        <label className={labelClassName}>Image</label>
                        <input className={inputClassName} type="file" accept="image/*" onChange={(e) => setCategoryForm((c) => ({ ...c, image: e.target.files?.[0] || null }))} />
                      </div>
                      <label className="flex items-center gap-3 text-sm text-white/70">
                        <input type="checkbox" checked={categoryForm.is_active} onChange={(e) => setCategoryForm((c) => ({ ...c, is_active: e.target.checked }))} />
                        Catégorie active
                      </label>
                      <Button type="submit" variant="gold" className="w-full justify-center" disabled={actionLoading === 'category'}>
                        <Save size={16} />
                        {categoryForm.id ? 'Mettre à jour' : 'Créer la catégorie'}
                      </Button>
                    </form>
                  </section>

                  <section className={cn(sectionPanelClassName, 'p-6')}>
                    <div className="mb-6">
                      <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">Arborescence</p>
                      <h3 className="mt-2 text-2xl text-white">Catégories du shop</h3>
                    </div>

                    <div className="space-y-4">
                      {filteredCategories.map((category) => (
                        <div key={category.id} className="flex flex-col gap-4 border border-white/10 bg-black/20 p-4 md:flex-row md:items-center md:justify-between">
                          <div>
                            <p className="text-lg text-white">{category.name}</p>
                            <p className="text-sm text-white/45">{category.slug}</p>
                            <p className="mt-2 text-sm text-white/60">{category.description || 'Aucune description'}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              onClick={() => setCategoryForm({
                                id: category.id,
                                name: category.name,
                                slug: category.slug,
                                description: category.description || '',
                                is_active: category.is_active,
                                image: null,
                              })}
                            >
                              Éditer
                            </Button>
                            <Button type="button" variant="ghost" className="text-red-300 hover:bg-red-500/10" onClick={() => deleteCategory(category.id)}>
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {section === 'orders' && (
                <section className={cn(sectionPanelClassName, 'p-6')}>
                  <div className="mb-6">
                    <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">Fulfillment</p>
                    <h3 className="mt-2 text-2xl text-white">Gestion des commandes</h3>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px] text-left text-sm">
                      <thead className="border-b border-white/10 text-[10px] font-bold uppercase tracking-[0.25em] text-white/30">
                        <tr>
                          <th className="pb-3">Commande</th>
                          <th className="pb-3">Client</th>
                          <th className="pb-3">Paiement</th>
                          <th className="pb-3">Montant</th>
                          <th className="pb-3">Date</th>
                          <th className="pb-3">Statut</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrders.map((order) => (
                          <tr key={order.id} className="border-b border-white/5 text-white/75">
                            <td className="py-3 font-semibold text-white">{order.order_number}</td>
                            <td className="py-3">{order.user_email}</td>
                            <td className="py-3">{order.payment_status}</td>
                            <td className="py-3">{formatCurrency(order.total)}</td>
                            <td className="py-3">{formatDateTime(order.created_at)}</td>
                            <td className="py-3">
                              <select
                                className={cn(inputClassName, 'min-w-[160px] py-2')}
                                value={order.status}
                                onChange={(e) => void updateOrderStatus(order.id, e.target.value)}
                                disabled={actionLoading === `order-${order.id}`}
                              >
                                {ORDER_STATUS_OPTIONS.map((status) => (
                                  <option key={status} value={status}>{status}</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {section === 'clients' && (
                <section className={cn(sectionPanelClassName, 'p-6')}>
                  <div className="mb-6">
                    <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">CRM</p>
                    <h3 className="mt-2 text-2xl text-white">Comptes clients</h3>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px] text-left text-sm">
                      <thead className="border-b border-white/10 text-[10px] font-bold uppercase tracking-[0.25em] text-white/30">
                        <tr>
                          <th className="pb-3">Client</th>
                          <th className="pb-3">Username</th>
                          <th className="pb-3">Tier</th>
                          <th className="pb-3">Points</th>
                          <th className="pb-3">Inscription</th>
                          <th className="pb-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((user) => (
                          <tr key={user.id} className="border-b border-white/5 text-white/75">
                            <td className="py-3">
                              <p className="font-semibold text-white">{user.full_name || `${user.first_name} ${user.last_name}`.trim() || user.email}</p>
                              <p className="text-white/45">{user.email}</p>
                            </td>
                            <td className="py-3">{user.username}</td>
                            <td className="py-3">{user.tier}</td>
                            <td className="py-3">{user.loyalty_points}</td>
                            <td className="py-3">{formatDateTime(user.date_joined)}</td>
                            <td className="py-3">
                              <div className="flex gap-2">
                                <Button type="button" variant="ghost" size="sm" onClick={() => toggleUserState(user, 'is_active')}>
                                  {user.is_active ? 'Désactiver' : 'Activer'}
                                </Button>
                                <Button type="button" variant="ghost" size="sm" onClick={() => toggleUserState(user, 'is_staff')}>
                                  <UserCog size={14} />
                                  {user.is_staff ? 'Retirer admin' : 'Promouvoir admin'}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {section === 'coupons' && (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[380px_1fr]">
                  <section className={cn(sectionPanelClassName, 'p-6')}>
                    <div className="mb-6">
                      <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">Promotions</p>
                      <h3 className="mt-2 text-2xl text-white">{couponForm.id ? 'Modifier' : 'Créer un coupon'}</h3>
                    </div>

                    <form className="space-y-4" onSubmit={saveCoupon}>
                      <div className="space-y-2">
                        <label className={labelClassName}>Code</label>
                        <input className={inputClassName} value={couponForm.code} onChange={(e) => setCouponForm((c) => ({ ...c, code: e.target.value.toUpperCase() }))} required />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className={labelClassName}>Type</label>
                          <select className={inputClassName} value={couponForm.type} onChange={(e) => setCouponForm((c) => ({ ...c, type: e.target.value }))}>
                            <option value="percentage">Pourcentage</option>
                            <option value="fixed">Montant fixe</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className={labelClassName}>Valeur</label>
                          <input className={inputClassName} type="number" value={couponForm.value} onChange={(e) => setCouponForm((c) => ({ ...c, value: e.target.value }))} required />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className={labelClassName}>Panier min</label>
                          <input className={inputClassName} type="number" value={couponForm.min_order_amount} onChange={(e) => setCouponForm((c) => ({ ...c, min_order_amount: e.target.value }))} />
                        </div>
                        <div className="space-y-2">
                          <label className={labelClassName}>Usages max</label>
                          <input className={inputClassName} type="number" value={couponForm.max_uses} onChange={(e) => setCouponForm((c) => ({ ...c, max_uses: e.target.value }))} />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className={labelClassName}>Début</label>
                          <input className={inputClassName} type="datetime-local" value={couponForm.valid_from} onChange={(e) => setCouponForm((c) => ({ ...c, valid_from: e.target.value }))} required />
                        </div>
                        <div className="space-y-2">
                          <label className={labelClassName}>Fin</label>
                          <input className={inputClassName} type="datetime-local" value={couponForm.valid_until} onChange={(e) => setCouponForm((c) => ({ ...c, valid_until: e.target.value }))} required />
                        </div>
                      </div>
                      <label className="flex items-center gap-3 text-sm text-white/70">
                        <input type="checkbox" checked={couponForm.is_active} onChange={(e) => setCouponForm((c) => ({ ...c, is_active: e.target.checked }))} />
                        Coupon actif
                      </label>
                      <Button type="submit" variant="gold" className="w-full justify-center" disabled={actionLoading === 'coupon'}>
                        <Save size={16} />
                        {couponForm.id ? 'Mettre à jour' : 'Créer le coupon'}
                      </Button>
                    </form>
                  </section>

                  <section className={cn(sectionPanelClassName, 'p-6')}>
                    <div className="mb-6">
                      <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/30">Catalogue promo</p>
                      <h3 className="mt-2 text-2xl text-white">Coupons disponibles</h3>
                    </div>

                    <div className="space-y-4">
                      {filteredCoupons.map((coupon) => (
                        <div key={coupon.id} className="flex flex-col gap-4 border border-white/10 bg-black/20 p-4 md:flex-row md:items-center md:justify-between">
                          <div>
                            <p className="text-xl text-white">{coupon.code}</p>
                            <p className="text-sm text-white/45">
                              {coupon.type} • valeur {coupon.value} • {coupon.current_uses}/{coupon.max_uses} usages
                            </p>
                            <p className="mt-2 text-sm text-white/60">
                              Valide du {formatDateTime(coupon.valid_from)} au {formatDateTime(coupon.valid_until)}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              onClick={() => setCouponForm({
                                id: coupon.id,
                                code: coupon.code,
                                type: coupon.type,
                                value: String(coupon.value),
                                min_order_amount: String(coupon.min_order_amount),
                                max_uses: String(coupon.max_uses),
                                valid_from: coupon.valid_from.slice(0, 16),
                                valid_until: coupon.valid_until.slice(0, 16),
                                is_active: coupon.is_active,
                              })}
                            >
                              Éditer
                            </Button>
                            <Button type="button" variant="ghost" className="text-red-300 hover:bg-red-500/10" onClick={() => deleteCoupon(coupon.id)}>
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

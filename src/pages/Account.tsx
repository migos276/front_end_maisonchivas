import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Package, Heart, Settings, LogOut, ChevronRight, MapPin, User, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import {
  addWishlistToCart,
  changeCustomerPassword,
  clearCustomerSession,
  createCustomerAddress,
  deleteCustomerAccount,
  extractApiErrorMessage,
  fetchCustomerAddresses,
  fetchCustomerOrders,
  fetchCustomerProfile,
  fetchCustomerWishlist,
  getCustomerSession,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
  removeCustomerAddress,
  removeWishlistProduct,
  setDefaultCustomerAddress,
  updateCustomerProfile,
  type AccountAddress,
  type AccountSession,
  type AccountUser,
} from '../lib/account';
import { toAbsoluteAssetUrl } from '../lib/backend';

type AccountTab = 'orders' | 'wishlist' | 'address' | 'settings';

interface AccountProps {
  initialTab?: AccountTab;
}

const accountQueryKeys = {
  profile: ['account', 'profile'] as const,
  orders: ['account', 'orders'] as const,
  wishlist: ['account', 'wishlist'] as const,
  addresses: ['account', 'addresses'] as const,
};

const getTabFromQuery = (search: string): AccountTab | null => {
  const value = new URLSearchParams(search).get('tab');
  if (value === 'orders' || value === 'wishlist' || value === 'address' || value === 'settings') {
    return value;
  }
  return null;
};

const statusLabelMap: Record<string, string> = {
  pending: 'En attente',
  processing: 'En traitement',
  shipped: 'Expediee',
  delivered: 'Livree',
  cancelled: 'Annulee',
};

const statusClassMap: Record<string, string> = {
  pending: 'bg-yellow-500/15 text-yellow-300',
  processing: 'bg-blue-500/15 text-blue-300',
  shipped: 'bg-cyan-500/15 text-cyan-300',
  delivered: 'bg-green-500/15 text-green-300',
  cancelled: 'bg-red-500/15 text-red-300',
};

const tierLabelMap: Record<string, string> = {
  rookie: 'Rookie',
  king: 'King',
  legend: 'Legend',
};

const formatMoney = (value: number | string) => `${Number(value || 0).toLocaleString()} FCFA`;

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

export const Account = ({ initialTab }: AccountProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const queryTab = useMemo(() => getTabFromQuery(location.search), [location.search]);

  const [session, setSession] = useState<AccountSession | null>(() => getCustomerSession());
  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab || queryTab || 'orders');

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    email: '',
    username: '',
    first_name: '',
    last_name: '',
    password: '',
    password_confirm: '',
  });

  const [profileForm, setProfileForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    language: 'fr',
    gender: 'other',
    date_of_birth: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [addressForm, setAddressForm] = useState({
    label: 'home' as 'home' | 'office' | 'other',
    full_name: '',
    phone: '',
    country: 'Cameroun',
    city: '',
    district: '',
    street: '',
    is_default: false,
  });

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
      return;
    }
    if (queryTab) {
      setActiveTab(queryTab);
    }
  }, [initialTab, queryTab]);

  const isAuthenticated = Boolean(session?.access);

  const profileQuery = useQuery({
    queryKey: accountQueryKeys.profile,
    queryFn: fetchCustomerProfile,
    enabled: isAuthenticated,
  });

  const ordersQuery = useQuery({
    queryKey: accountQueryKeys.orders,
    queryFn: fetchCustomerOrders,
    enabled: isAuthenticated,
  });

  const wishlistQuery = useQuery({
    queryKey: accountQueryKeys.wishlist,
    queryFn: fetchCustomerWishlist,
    enabled: isAuthenticated,
  });

  const addressesQuery = useQuery({
    queryKey: accountQueryKeys.addresses,
    queryFn: fetchCustomerAddresses,
    enabled: isAuthenticated,
  });

  useEffect(() => {
    const profile = profileQuery.data;
    if (!profile) return;

    setProfileForm({
      first_name: profile.first_name || '',
      last_name: profile.last_name || '',
      phone: profile.phone || '',
      language: profile.language || 'fr',
      gender: profile.gender || 'other',
      date_of_birth: profile.date_of_birth || '',
    });

    const current = getCustomerSession();
    if (current?.user?.id === profile.id) {
      const nextSession = {
        ...current,
        user: {
          ...current.user,
          ...profile,
        },
      };
      localStorage.setItem('user_session', JSON.stringify(nextSession));
      setSession(nextSession);
    }
  }, [profileQuery.data]);

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => loginCustomer(email, password),
    onSuccess: (nextSession) => {
      setAuthError('');
      setAuthSuccess('Connexion reussie.');
      setSession(nextSession);
      queryClient.invalidateQueries({ queryKey: ['account'] });
    },
    onError: (error) => {
      setAuthSuccess('');
      setAuthError(extractApiErrorMessage(error, 'Connexion impossible.'));
    },
  });

  const registerMutation = useMutation({
    mutationFn: registerCustomer,
    onSuccess: (nextSession) => {
      setAuthError('');
      setAuthSuccess('Compte cree et connecte avec succes.');
      setSession(nextSession);
      queryClient.invalidateQueries({ queryKey: ['account'] });
    },
    onError: (error) => {
      setAuthSuccess('');
      setAuthError(extractApiErrorMessage(error, 'Inscription impossible.'));
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logoutCustomer,
    onSuccess: () => {
      setSession(null);
      queryClient.clear();
      navigate('/');
    },
  });

  const profileUpdateMutation = useMutation({
    mutationFn: updateCustomerProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.profile });
      setAuthSuccess('Profil mis a jour.');
    },
    onError: (error) => {
      setAuthError(extractApiErrorMessage(error, 'Impossible de mettre a jour le profil.'));
    },
  });

  const passwordMutation = useMutation({
    mutationFn: ({ oldPassword, newPassword }: { oldPassword: string; newPassword: string }) =>
      changeCustomerPassword(oldPassword, newPassword),
    onSuccess: () => {
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      setAuthSuccess('Mot de passe modifie.');
    },
    onError: (error) => {
      setAuthError(extractApiErrorMessage(error, 'Impossible de modifier le mot de passe.'));
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: deleteCustomerAccount,
    onSuccess: async () => {
      clearCustomerSession();
      setSession(null);
      queryClient.clear();
      navigate('/');
    },
    onError: (error) => {
      setAuthError(extractApiErrorMessage(error, 'Suppression du compte impossible.'));
    },
  });

  const createAddressMutation = useMutation({
    mutationFn: createCustomerAddress,
    onSuccess: () => {
      setAddressForm({
        label: 'home',
        full_name: '',
        phone: '',
        country: 'Cameroun',
        city: '',
        district: '',
        street: '',
        is_default: false,
      });
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.addresses });
      setAuthSuccess('Adresse ajoutee.');
    },
    onError: (error) => {
      setAuthError(extractApiErrorMessage(error, 'Impossible d ajouter l adresse.'));
    },
  });

  const setDefaultAddressMutation = useMutation({
    mutationFn: setDefaultCustomerAddress,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.addresses });
    },
  });

  const removeAddressMutation = useMutation({
    mutationFn: removeCustomerAddress,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.addresses });
    },
  });

  const removeWishlistMutation = useMutation({
    mutationFn: removeWishlistProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.wishlist });
    },
  });

  const addWishlistToCartMutation = useMutation({
    mutationFn: addWishlistToCart,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      setAuthSuccess('Favoris ajoutes au panier.');
    },
    onError: (error) => {
      setAuthError(extractApiErrorMessage(error, 'Impossible d ajouter les favoris au panier.'));
    },
  });

  const profile: AccountUser | null = profileQuery.data || session?.user || null;
  const orders = Array.isArray(ordersQuery.data) ? ordersQuery.data : [];
  const wishlist = wishlistQuery.data;
  const addresses = Array.isArray(addressesQuery.data) ? (addressesQuery.data as AccountAddress[]) : [];

  const tabs = [
    { id: 'orders' as const, label: 'Commandes', icon: Package },
    { id: 'wishlist' as const, label: 'Favoris', icon: Heart },
    { id: 'address' as const, label: 'Adresses', icon: MapPin },
    { id: 'settings' as const, label: 'Parametres', icon: Settings },
  ];

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    await loginMutation.mutateAsync(loginForm);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    const email = registerForm.email.trim().toLowerCase();
    const username = registerForm.username.trim();
    const password = registerForm.password;
    const passwordConfirm = registerForm.password_confirm;

    if (!email) {
      setAuthError('Veuillez saisir une adresse email valide.');
      return;
    }

    if (!username || username.length < 3) {
      setAuthError("Le nom d utilisateur doit contenir au moins 3 caracteres.");
      return;
    }

    if (password.length < 8) {
      setAuthError('Le mot de passe doit contenir au moins 8 caracteres.');
      return;
    }

    if (password !== passwordConfirm) {
      setAuthError('La confirmation du mot de passe ne correspond pas.');
      return;
    }

    await registerMutation.mutateAsync({
      ...registerForm,
      email,
      username,
      password,
      password_confirm: passwordConfirm,
    });
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    await profileUpdateMutation.mutateAsync({
      first_name: profileForm.first_name,
      last_name: profileForm.last_name,
      phone: profileForm.phone,
      language: profileForm.language,
      gender: profileForm.gender,
      date_of_birth: profileForm.date_of_birth || null,
    });
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setAuthError('La confirmation du nouveau mot de passe ne correspond pas.');
      return;
    }

    await passwordMutation.mutateAsync({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword,
    });
  };

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    await createAddressMutation.mutateAsync(addressForm);
  };

  if (!isAuthenticated) {
    return (
      <div className="pt-32 pb-20 min-h-screen">
        <div className="container mx-auto px-6 max-w-3xl">
          <div className="mb-10 text-center">
            <h1 className="text-5xl md:text-7xl mb-4">MON COMPTE</h1>
            <p className="text-white/40 font-modern uppercase tracking-widest text-xs">
              Connectez-vous ou creez un compte pour suivre vos commandes, adresses et favoris.
            </p>
          </div>

          <div className="bg-concrete border border-white/10 p-8 md:p-10">
            <div className="flex gap-2 mb-8">
              <button
                className={`px-5 py-3 text-xs font-bold uppercase tracking-widest transition-all ${
                  authMode === 'login' ? 'bg-gold text-deep-black' : 'bg-white/5 text-white/70 hover:bg-white/10'
                }`}
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                  setAuthSuccess('');
                }}
              >
                Connexion
              </button>
              <button
                className={`px-5 py-3 text-xs font-bold uppercase tracking-widest transition-all ${
                  authMode === 'register' ? 'bg-gold text-deep-black' : 'bg-white/5 text-white/70 hover:bg-white/10'
                }`}
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                  setAuthSuccess('');
                }}
              >
                Inscription
              </button>
            </div>

            {authError && <p className="mb-5 text-red-300 text-xs font-bold uppercase tracking-widest">{authError}</p>}
            {authSuccess && <p className="mb-5 text-green-300 text-xs font-bold uppercase tracking-widest">{authSuccess}</p>}

            {authMode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Email ou username</label>
                  <input
                    required
                    type="text"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm((prev) => ({ ...prev, email: e.target.value }))}
                    className="w-full bg-deep-black border border-white/10 px-4 py-4 text-sm focus:outline-none focus:border-gold"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Mot de passe</label>
                  <input
                    required
                    type="password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))}
                    className="w-full bg-deep-black border border-white/10 px-4 py-4 text-sm focus:outline-none focus:border-gold"
                  />
                </div>
                <Button type="submit" variant="gold" size="lg" className="w-full justify-center" disabled={loginMutation.isPending}>
                  {loginMutation.isPending ? 'Connexion...' : 'Se connecter'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Prenom</label>
                    <input
                      type="text"
                      value={registerForm.first_name}
                      onChange={(e) => setRegisterForm((prev) => ({ ...prev, first_name: e.target.value }))}
                      className="w-full bg-deep-black border border-white/10 px-4 py-4 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Nom</label>
                    <input
                      type="text"
                      value={registerForm.last_name}
                      onChange={(e) => setRegisterForm((prev) => ({ ...prev, last_name: e.target.value }))}
                      className="w-full bg-deep-black border border-white/10 px-4 py-4 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Email</label>
                  <input
                    required
                    type="email"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, email: e.target.value }))}
                    className="w-full bg-deep-black border border-white/10 px-4 py-4 text-sm focus:outline-none focus:border-gold"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Nom d utilisateur</label>
                  <input
                    required
                    type="text"
                    minLength={3}
                    value={registerForm.username}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, username: e.target.value }))}
                    className="w-full bg-deep-black border border-white/10 px-4 py-4 text-sm focus:outline-none focus:border-gold"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Mot de passe</label>
                    <input
                      required
                      type="password"
                      minLength={8}
                      value={registerForm.password}
                      onChange={(e) => setRegisterForm((prev) => ({ ...prev, password: e.target.value }))}
                      className="w-full bg-deep-black border border-white/10 px-4 py-4 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Confirmation</label>
                    <input
                      required
                      type="password"
                      minLength={8}
                      value={registerForm.password_confirm}
                      onChange={(e) => setRegisterForm((prev) => ({ ...prev, password_confirm: e.target.value }))}
                      className="w-full bg-deep-black border border-white/10 px-4 py-4 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>
                <Button
                  type="submit"
                  variant="gold"
                  size="lg"
                  className="w-full justify-center"
                  disabled={registerMutation.isPending}
                >
                  {registerMutation.isPending ? 'Inscription...' : 'Creer mon compte'}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-32 pb-20 min-h-screen">
      <div className="container mx-auto px-6">
        <section className="mb-12 flex flex-col md:flex-row items-center gap-8 p-8 bg-concrete border border-white/10">
          <div className="w-24 h-24 rounded-full bg-deep-black border-2 border-gold flex items-center justify-center text-gold">
            <User size={34} />
          </div>

          <div className="text-center md:text-left flex-grow">
            <h1 className="text-3xl md:text-5xl mb-2 uppercase">{profile?.full_name || profile?.username || 'Client'}</h1>
            <p className="text-white/40 font-modern uppercase tracking-widest text-xs mb-5">
              Membre {tierLabelMap[profile?.tier || 'rookie'] || profile?.tier || 'Rookie'} depuis{' '}
              {profile?.date_joined ? formatDate(profile.date_joined) : '-'}
            </p>
            <div className="flex flex-wrap justify-center md:justify-start gap-3">
              <div className="bg-deep-black px-5 py-2 border border-white/10 flex flex-col items-center">
                <span className="text-gold font-display text-xl">{orders.length}</span>
                <span className="text-[10px] text-white/40 font-modern uppercase tracking-widest">Commandes</span>
              </div>
              <div className="bg-deep-black px-5 py-2 border border-white/10 flex flex-col items-center">
                <span className="text-gold font-display text-xl">{profile?.loyalty_points || 0}</span>
                <span className="text-[10px] text-white/40 font-modern uppercase tracking-widest">Points</span>
              </div>
              <div className="bg-deep-black px-5 py-2 border border-white/10 flex flex-col items-center">
                <span className="text-gold font-display text-xl">{wishlist?.items_count || 0}</span>
                <span className="text-[10px] text-white/40 font-modern uppercase tracking-widest">Favoris</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => logoutMutation.mutate()}
            className="flex items-center gap-2 text-white/50 hover:text-red-400 transition-colors font-modern text-xs uppercase tracking-widest"
          >
            <LogOut size={18} /> Deconnexion
          </button>
        </section>

        {(authError || authSuccess) && (
          <div className="mb-8 space-y-2">
            {authError && <p className="text-red-300 text-xs font-bold uppercase tracking-widest">{authError}</p>}
            {authSuccess && <p className="text-green-300 text-xs font-bold uppercase tracking-widest">{authSuccess}</p>}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
          <div className="lg:col-span-1 space-y-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-4 px-6 py-4 font-modern text-xs uppercase tracking-widest transition-all ${
                  activeTab === tab.id ? 'bg-gold text-deep-black font-bold' : 'text-white/40 hover:bg-white/5 hover:text-white'
                }`}
              >
                <tab.icon size={18} />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="lg:col-span-3">
            <AnimatePresence mode="wait">
              {activeTab === 'orders' && (
                <motion.div
                  key="orders"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-6"
                >
                  <h2 className="text-3xl font-display uppercase tracking-widest mb-8">Historique des commandes</h2>

                  {ordersQuery.isLoading && <p className="text-white/50">Chargement des commandes...</p>}
                  {!ordersQuery.isLoading && orders.length === 0 && (
                    <div className="bg-concrete border border-white/10 p-8 text-center">
                      <p className="text-white/50 font-modern uppercase tracking-widest text-xs mb-6">
                        Aucune commande pour le moment.
                      </p>
                      <Link to="/shop">
                        <Button variant="gold">Decouvrir le shop</Button>
                      </Link>
                    </div>
                  )}

                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-concrete border border-white/10 p-6 flex flex-col md:flex-row items-center justify-between gap-6"
                    >
                      <div className="flex items-center gap-6">
                        <div className="w-14 h-14 bg-deep-black flex items-center justify-center text-gold">
                          <Package size={28} />
                        </div>
                        <div>
                          <h4 className="font-display text-xl">COMMANDE #{order.order_number}</h4>
                          <p className="text-white/40 font-modern text-[10px] uppercase tracking-widest">
                            Passee le {formatDate(order.created_at)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-center md:items-end">
                        <span
                          className={`text-[10px] font-bold px-3 py-1 uppercase tracking-widest mb-2 ${statusClassMap[order.status] || 'bg-white/10 text-white'}`}
                        >
                          {statusLabelMap[order.status] || order.status}
                        </span>
                        <span className="text-xl font-modern font-bold">{formatMoney(order.total)}</span>
                      </div>

                      <button className="w-11 h-11 border border-white/10 flex items-center justify-center text-white/40 hover:text-gold hover:border-gold transition-all">
                        <ChevronRight size={22} />
                      </button>
                    </div>
                  ))}
                </motion.div>
              )}

              {activeTab === 'wishlist' && (
                <motion.div
                  key="wishlist"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-6"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <h2 className="text-3xl font-display uppercase tracking-widest">Vos favoris</h2>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addWishlistToCartMutation.mutate()}
                      disabled={addWishlistToCartMutation.isPending || !wishlist?.items_count}
                    >
                      Ajouter tout au panier
                    </Button>
                  </div>

                  {wishlistQuery.isLoading && <p className="text-white/50">Chargement des favoris...</p>}

                  {!wishlistQuery.isLoading && !wishlist?.items?.length && (
                    <div className="bg-concrete border border-white/10 p-8 text-center">
                      <Heart size={40} className="text-white/20 mx-auto mb-5" />
                      <p className="text-white/50 font-modern uppercase tracking-widest text-xs mb-6">
                        Votre liste de favoris est vide.
                      </p>
                      <Link to="/shop">
                        <Button variant="gold">Explorer le shop</Button>
                      </Link>
                    </div>
                  )}

                  <div className="space-y-4">
                    {(wishlist?.items || []).map((item) => (
                      <div key={item.id} className="bg-concrete border border-white/10 p-4 flex items-center gap-4">
                        <div className="w-16 h-20 bg-deep-black overflow-hidden">
                          {item.product?.primary_image?.image ? (
                            <img
                              src={toAbsoluteAssetUrl(item.product.primary_image.image)}
                              alt={item.product.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[9px] uppercase text-white/30">Image</div>
                          )}
                        </div>

                        <div className="flex-grow">
                          <Link
                            to={item.product?.slug ? `/product/${item.product.slug}` : '/shop'}
                            className="font-display text-lg hover:text-gold transition-colors"
                          >
                            {item.product?.name}
                          </Link>
                          <p className="text-white/40 text-[10px] uppercase tracking-widest font-modern">
                            Ajoute le {formatDate(item.added_at)}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-gold font-bold mb-2">
                            {formatMoney(item.product?.sale_price || item.product?.base_price || 0)}
                          </p>
                          <button
                            onClick={() => removeWishlistMutation.mutate(String(item.product?.id || ''))}
                            className="text-xs text-red-300 uppercase tracking-widest"
                            disabled={removeWishlistMutation.isPending}
                          >
                            Retirer
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeTab === 'address' && (
                <motion.div
                  key="address"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-8"
                >
                  <h2 className="text-3xl font-display uppercase tracking-widest">Mes adresses</h2>

                  <div className="space-y-4">
                    {addressesQuery.isLoading && <p className="text-white/50">Chargement des adresses...</p>}

                    {!addressesQuery.isLoading && addresses.length === 0 && (
                      <div className="bg-concrete border border-white/10 p-6 text-white/50 text-sm">
                        Aucune adresse enregistree.
                      </div>
                    )}

                    {addresses.map((address) => (
                      <div key={address.id} className="bg-concrete border border-white/10 p-5 flex flex-col md:flex-row md:items-center gap-5">
                        <div className="flex-grow">
                          <p className="font-display text-xl uppercase">{address.full_name}</p>
                          <p className="text-white/70 text-sm">{address.street}</p>
                          <p className="text-white/70 text-sm">
                            {address.district ? `${address.district}, ` : ''}
                            {address.city}, {address.country}
                          </p>
                          <p className="text-white/40 text-[10px] uppercase tracking-widest mt-2">{address.phone}</p>
                        </div>

                        <div className="flex items-center gap-3">
                          {address.is_default ? (
                            <span className="px-3 py-1 text-[10px] uppercase tracking-widest bg-gold text-deep-black font-bold">
                              Par defaut
                            </span>
                          ) : (
                            <button
                              className="text-[10px] uppercase tracking-widest text-gold"
                              onClick={() => setDefaultAddressMutation.mutate(address.id)}
                              disabled={setDefaultAddressMutation.isPending}
                            >
                              Definir par defaut
                            </button>
                          )}

                          <button
                            className="text-red-300 hover:text-red-200"
                            onClick={() => removeAddressMutation.mutate(address.id)}
                            disabled={removeAddressMutation.isPending}
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleCreateAddress} className="bg-concrete border border-white/10 p-6 space-y-5">
                    <h3 className="text-xl font-display uppercase tracking-widest">Ajouter une adresse</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Nom complet</label>
                        <input
                          required
                          type="text"
                          value={addressForm.full_name}
                          onChange={(e) => setAddressForm((prev) => ({ ...prev, full_name: e.target.value }))}
                          className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Telephone</label>
                        <input
                          required
                          type="text"
                          value={addressForm.phone}
                          onChange={(e) => setAddressForm((prev) => ({ ...prev, phone: e.target.value }))}
                          className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Pays</label>
                        <input
                          required
                          type="text"
                          value={addressForm.country}
                          onChange={(e) => setAddressForm((prev) => ({ ...prev, country: e.target.value }))}
                          className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Ville</label>
                        <input
                          required
                          type="text"
                          value={addressForm.city}
                          onChange={(e) => setAddressForm((prev) => ({ ...prev, city: e.target.value }))}
                          className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Quartier</label>
                        <input
                          type="text"
                          value={addressForm.district}
                          onChange={(e) => setAddressForm((prev) => ({ ...prev, district: e.target.value }))}
                          className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-white/40">Rue / Adresse</label>
                      <input
                        required
                        type="text"
                        value={addressForm.street}
                        onChange={(e) => setAddressForm((prev) => ({ ...prev, street: e.target.value }))}
                        className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                      />
                    </div>

                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Type</label>
                        <select
                          value={addressForm.label}
                          onChange={(e) => setAddressForm((prev) => ({ ...prev, label: e.target.value as 'home' | 'office' | 'other' }))}
                          className="bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        >
                          <option value="home">Domicile</option>
                          <option value="office">Bureau</option>
                          <option value="other">Autre</option>
                        </select>
                      </div>

                      <label className="flex items-center gap-2 text-xs text-white/70 uppercase tracking-widest">
                        <input
                          type="checkbox"
                          checked={addressForm.is_default}
                          onChange={(e) => setAddressForm((prev) => ({ ...prev, is_default: e.target.checked }))}
                        />
                        Adresse par defaut
                      </label>
                    </div>

                    <Button type="submit" variant="gold" size="md" disabled={createAddressMutation.isPending}>
                      {createAddressMutation.isPending ? 'Enregistrement...' : 'Ajouter l adresse'}
                    </Button>
                  </form>
                </motion.div>
              )}

              {activeTab === 'settings' && (
                <motion.div
                  key="settings"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-8"
                >
                  <h2 className="text-3xl font-display uppercase tracking-widest">Parametres du compte</h2>

                  <form onSubmit={handleProfileSubmit} className="bg-concrete border border-white/10 p-6 space-y-5">
                    <h3 className="text-xl font-display uppercase tracking-widest">Informations personnelles</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Prenom</label>
                        <input
                          type="text"
                          value={profileForm.first_name}
                          onChange={(e) => setProfileForm((prev) => ({ ...prev, first_name: e.target.value }))}
                          className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Nom</label>
                        <input
                          type="text"
                          value={profileForm.last_name}
                          onChange={(e) => setProfileForm((prev) => ({ ...prev, last_name: e.target.value }))}
                          className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Telephone</label>
                        <input
                          type="text"
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))}
                          className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Langue</label>
                        <select
                          value={profileForm.language}
                          onChange={(e) => setProfileForm((prev) => ({ ...prev, language: e.target.value }))}
                          className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        >
                          <option value="fr">Francais</option>
                          <option value="en">Anglais</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Genre</label>
                        <select
                          value={profileForm.gender}
                          onChange={(e) => setProfileForm((prev) => ({ ...prev, gender: e.target.value }))}
                          className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        >
                          <option value="male">Homme</option>
                          <option value="female">Femme</option>
                          <option value="other">Autre</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-white/40">Date de naissance</label>
                      <input
                        type="date"
                        value={profileForm.date_of_birth}
                        onChange={(e) => setProfileForm((prev) => ({ ...prev, date_of_birth: e.target.value }))}
                        className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                      />
                    </div>

                    <Button type="submit" variant="gold" size="md" disabled={profileUpdateMutation.isPending}>
                      {profileUpdateMutation.isPending ? 'Mise a jour...' : 'Enregistrer le profil'}
                    </Button>
                  </form>

                  <form onSubmit={handlePasswordSubmit} className="bg-concrete border border-white/10 p-6 space-y-5">
                    <h3 className="text-xl font-display uppercase tracking-widest">Securite</h3>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-white/40">Mot de passe actuel</label>
                      <input
                        required
                        type="password"
                        value={passwordForm.oldPassword}
                        onChange={(e) => setPasswordForm((prev) => ({ ...prev, oldPassword: e.target.value }))}
                        className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Nouveau mot de passe</label>
                        <input
                          required
                          type="password"
                          value={passwordForm.newPassword}
                          onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                          className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Confirmation</label>
                        <input
                          required
                          type="password"
                          value={passwordForm.confirmPassword}
                          onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                          className="w-full bg-deep-black border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-gold"
                        />
                      </div>
                    </div>

                    <Button type="submit" variant="outline" size="md" disabled={passwordMutation.isPending}>
                      {passwordMutation.isPending ? 'Mise a jour...' : 'Modifier le mot de passe'}
                    </Button>
                  </form>

                  <div className="bg-red-500/5 border border-red-500/30 p-6">
                    <h3 className="text-xl font-display uppercase tracking-widest text-red-200 mb-2">Zone sensible</h3>
                    <p className="text-red-100/70 text-sm mb-4">La suppression du compte est definitive.</p>
                    <Button
                      variant="outline"
                      className="border-red-400 text-red-200 hover:bg-red-500/20"
                      onClick={() => {
                        const confirmed = window.confirm('Supprimer definitivement ce compte ?');
                        if (confirmed) {
                          deleteAccountMutation.mutate();
                        }
                      }}
                      disabled={deleteAccountMutation.isPending}
                    >
                      {deleteAccountMutation.isPending ? 'Suppression...' : 'Supprimer mon compte'}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

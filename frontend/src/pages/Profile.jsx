import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, LogOut, MapPin, Package, Plus, Star, Trash2, User } from "lucide-react";
import api, { errorMessage, fieldErrors } from "../lib/api";
import cn from "../lib/cn";
import Seo from "../components/ui/Seo";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const EMPTY_ADDRESS = {
    label: "Home",
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
};

const TABS = [
    { id: "details", label: "My details", icon: User },
    { id: "addresses", label: "Addresses", icon: MapPin },
    { id: "password", label: "Password", icon: Star },
];

const Profile = () => {
    const toast = useToast();
    const { user, logout, refreshUser } = useAuth();

    const [tab, setTab] = useState("details");
    const [profile, setProfile] = useState({ name: "", phone: "" });
    const [savingProfile, setSavingProfile] = useState(false);

    const [addresses, setAddresses] = useState([]);
    const [addForm, setAddForm] = useState(EMPTY_ADDRESS);
    const [addOpen, setAddOpen] = useState(false);
    const [addErrors, setAddErrors] = useState({});

    const [passwords, setPasswords] = useState({ currentPassword: "", password: "" });
    const [savingPassword, setSavingPassword] = useState(false);

    useEffect(() => {
        if (user) setProfile({ name: user.name || "", phone: user.phone || "" });
    }, [user]);

    useEffect(() => {
        api.get("/auth/addresses")
            .then(({ data }) => setAddresses(data || []))
            .catch(() => setAddresses([]));
    }, []);

    const saveProfile = async (event) => {
        event.preventDefault();
        setSavingProfile(true);
        try {
            await api.put("/auth/profile", {
                name: profile.name.trim(),
                ...(profile.phone ? { phone: profile.phone } : {}),
            });
            await refreshUser();
            toast.success("Details saved");
        } catch (error) {
            toast.error(errorMessage(error, "Could not save your details"));
        } finally {
            setSavingProfile(false);
        }
    };

    const addAddress = async (event) => {
        event.preventDefault();
        setAddErrors({});
        try {
            const { data } = await api.post("/auth/addresses", addForm);
            setAddresses(data);
            setAddForm(EMPTY_ADDRESS);
            setAddOpen(false);
            toast.success("Address added");
        } catch (error) {
            setAddErrors(fieldErrors(error));
            toast.error(errorMessage(error, "Could not add that address"));
        }
    };

    const removeAddress = async (addressId) => {
        try {
            const { data } = await api.delete(`/auth/addresses/${addressId}`);
            setAddresses(data);
            toast.success("Address removed");
        } catch (error) {
            toast.error(errorMessage(error, "Could not remove that address"));
        }
    };

    const makeDefault = async (addressId) => {
        try {
            const { data } = await api.put(`/auth/addresses/${addressId}/default`);
            setAddresses(data);
        } catch (error) {
            toast.error(errorMessage(error, "Could not set that as default"));
        }
    };

    const changePassword = async (event) => {
        event.preventDefault();
        setSavingPassword(true);
        try {
            await api.post("/auth/change-password", passwords);
            setPasswords({ currentPassword: "", password: "" });
            toast.success("Password updated");
        } catch (error) {
            toast.error(errorMessage(error, "Could not change your password"));
        } finally {
            setSavingPassword(false);
        }
    };

    return (
        <>
            <Seo title="My account" noIndex />

            <div className="shell px-4 py-6 sm:px-6 lg:px-8">
                <h1 className="font-display text-2xl sm:text-3xl">MY ACCOUNT</h1>
                <p className="mt-1 text-sm text-muted">
                    {user?.email}
                    {user?.customerId ? ` · ${user.customerId}` : ""}
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <Link to="/my-orders" className="card flex items-center gap-3 p-4 hover:border-muted">
                        <Package size={18} className="text-primary" />
                        <span className="text-sm font-semibold">My orders</span>
                    </Link>
                    <Link to="/wishlist" className="card flex items-center gap-3 p-4 hover:border-muted">
                        <Heart size={18} className="text-primary" />
                        <span className="text-sm font-semibold">Wishlist</span>
                    </Link>
                    <button type="button" onClick={logout} className="card flex items-center gap-3 p-4 hover:border-muted">
                        <LogOut size={18} className="text-primary" />
                        <span className="text-sm font-semibold">Sign out</span>
                    </button>
                </div>

                <div className="mt-8 no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                    {TABS.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setTab(id)}
                            className={cn("chip shrink-0", tab === id && "chip-active")}
                            aria-pressed={tab === id}
                        >
                            <Icon size={14} /> {label}
                        </button>
                    ))}
                </div>

                <div className="mt-5 max-w-xl">
                    {tab === "details" && (
                        <form onSubmit={saveProfile} className="card space-y-4 p-4">
                            <div>
                                <label className="label" htmlFor="name">
                                    Full name
                                </label>
                                <input
                                    id="name"
                                    className="field"
                                    value={profile.name}
                                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                                    autoComplete="name"
                                    required
                                />
                            </div>
                            <div>
                                <label className="label" htmlFor="profile-phone">
                                    Mobile number
                                </label>
                                <input
                                    id="profile-phone"
                                    className="field"
                                    value={profile.phone}
                                    onChange={(e) =>
                                        setProfile({ ...profile, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })
                                    }
                                    inputMode="numeric"
                                    autoComplete="tel-national"
                                    placeholder="10-digit number"
                                />
                            </div>
                            <p className="text-xs text-muted">Your email is fixed to {user?.email}.</p>
                            <button type="submit" className="btn-primary w-full sm:w-auto" disabled={savingProfile}>
                                {savingProfile ? "Saving…" : "Save details"}
                            </button>
                        </form>
                    )}

                    {tab === "addresses" && (
                        <div className="space-y-3">
                            {addresses.length === 0 && !addOpen && (
                                <p className="rounded-xl bg-surface-alt px-3 py-3 text-sm text-muted">
                                    No addresses saved yet. They are stored on your account, so checkout is quicker next
                                    time.
                                </p>
                            )}

                            {addresses.map((address) => (
                                <div key={address._id} className="card p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="text-sm">
                                            <p className="font-bold">
                                                {address.fullName}
                                                {address.isDefault && (
                                                    <span className="ml-2 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                                                        Default
                                                    </span>
                                                )}
                                            </p>
                                            <p className="mt-0.5 text-muted">
                                                {address.addressLine1}
                                                {address.addressLine2 ? `, ${address.addressLine2}` : ""}, {address.city},{" "}
                                                {address.state} {address.pincode}
                                            </p>
                                            <p className="mt-0.5 text-muted">{address.phone}</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => removeAddress(address._id)}
                                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-alt hover:text-primary"
                                            aria-label="Remove address"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                    {!address.isDefault && (
                                        <button
                                            type="button"
                                            onClick={() => makeDefault(address._id)}
                                            className="mt-2 text-xs font-bold text-primary hover:underline"
                                        >
                                            Make this my default
                                        </button>
                                    )}
                                </div>
                            ))}

                            {addOpen ? (
                                <form onSubmit={addAddress} className="card space-y-3 p-4">
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="sm:col-span-2">
                                            <label className="label" htmlFor="a-fullName">
                                                Full name
                                            </label>
                                            <input
                                                id="a-fullName"
                                                className="field"
                                                value={addForm.fullName}
                                                onChange={(e) => setAddForm({ ...addForm, fullName: e.target.value })}
                                                required
                                            />
                                            {addErrors.fullName && (
                                                <p className="mt-1 text-xs text-primary">{addErrors.fullName}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="label" htmlFor="a-phone">
                                                Mobile number
                                            </label>
                                            <input
                                                id="a-phone"
                                                className="field"
                                                value={addForm.phone}
                                                onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                                                inputMode="numeric"
                                                maxLength={10}
                                                required
                                            />
                                            {addErrors.phone && <p className="mt-1 text-xs text-primary">{addErrors.phone}</p>}
                                        </div>
                                        <div>
                                            <label className="label" htmlFor="a-pincode">
                                                Pincode
                                            </label>
                                            <input
                                                id="a-pincode"
                                                className="field"
                                                value={addForm.pincode}
                                                onChange={(e) => setAddForm({ ...addForm, pincode: e.target.value })}
                                                inputMode="numeric"
                                                maxLength={6}
                                                required
                                            />
                                            {addErrors.pincode && (
                                                <p className="mt-1 text-xs text-primary">{addErrors.pincode}</p>
                                            )}
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label className="label" htmlFor="a-line1">
                                                House / street
                                            </label>
                                            <input
                                                id="a-line1"
                                                className="field"
                                                value={addForm.addressLine1}
                                                onChange={(e) => setAddForm({ ...addForm, addressLine1: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="label" htmlFor="a-city">
                                                City
                                            </label>
                                            <input
                                                id="a-city"
                                                className="field"
                                                value={addForm.city}
                                                onChange={(e) => setAddForm({ ...addForm, city: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="label" htmlFor="a-state">
                                                State
                                            </label>
                                            <input
                                                id="a-state"
                                                className="field"
                                                value={addForm.state}
                                                onChange={(e) => setAddForm({ ...addForm, state: e.target.value })}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-2 sm:flex-row">
                                        <button type="button" onClick={() => setAddOpen(false)} className="btn-ghost">
                                            Cancel
                                        </button>
                                        <button type="submit" className="btn-primary sm:ml-auto">
                                            Save address
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <button type="button" onClick={() => setAddOpen(true)} className="btn-outline w-full sm:w-auto">
                                    <Plus size={16} /> Add an address
                                </button>
                            )}
                        </div>
                    )}

                    {tab === "password" && (
                        <form onSubmit={changePassword} className="card space-y-4 p-4">
                            <div>
                                <label className="label" htmlFor="currentPassword">
                                    Current password
                                </label>
                                <input
                                    id="currentPassword"
                                    type="password"
                                    className="field"
                                    value={passwords.currentPassword}
                                    onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                                    autoComplete="current-password"
                                    required
                                />
                            </div>
                            <div>
                                <label className="label" htmlFor="newPassword">
                                    New password
                                </label>
                                <input
                                    id="newPassword"
                                    type="password"
                                    className="field"
                                    value={passwords.password}
                                    onChange={(e) => setPasswords({ ...passwords, password: e.target.value })}
                                    autoComplete="new-password"
                                    required
                                />
                                <p className="mt-1 text-xs text-muted">
                                    At least 8 characters with a capital letter, a small letter and a number.
                                </p>
                            </div>
                            <button type="submit" className="btn-primary w-full sm:w-auto" disabled={savingPassword}>
                                {savingPassword ? "Saving…" : "Change password"}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </>
    );
};

export default Profile;

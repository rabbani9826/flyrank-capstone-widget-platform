import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import './Dashboard.css';

function Dashboard({ user, onLogout }) {
    const [widgets, setWidgets] = useState([]);
    const [submissions, setSubmissions] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [activeTab, setActiveTab] = useState('overview');
    const [showModal, setShowModal] = useState(false);
    const [editingWidget, setEditingWidget] = useState(null);
    const [saving, setSaving] = useState(false);

    // Analytics state
    const [analytics, setAnalytics] = useState({
        summary: {},
        dailyTrend: [],
        widgets: [],
        locations: []
    });

    const [analyticsDays, setAnalyticsDays] = useState(7);
    const [analyticsLoading, setAnalyticsLoading] = useState(false);
    const [analyticsError, setAnalyticsError] = useState('');

    const emptyForm = {
        title: '',
        description: '',
        widget_type: 'contact',
        button_text: 'Submit',
        fields: '[]'
    };

    const [formData, setFormData] = useState(emptyForm);

    // Load dashboard data
    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const [widgetResponse, submissionResponse] =
                await Promise.all([
                    api.get('/widgets'),
                    api.get('/submissions')
                ]);

            setWidgets(widgetResponse.data.widgets || []);
            setSubmissions(submissionResponse.data.submissions || []);

        } catch (err) {
            console.error('Dashboard loading error:', err);

            setError(
                err.response?.data?.message ||
                'Unable to load dashboard data. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadDashboard();
    }, [loadDashboard]);

    // Load analytics from backend
    const loadAnalytics = useCallback(async () => {
        setAnalyticsLoading(true);
        setAnalyticsError('');

        try {
            const [
                overviewResponse,
                widgetResponse,
                locationResponse
            ] = await Promise.all([
                api.get(`/analytics/overview?days=${analyticsDays}`),
                api.get('/analytics/widgets'),
                api.get('/analytics/locations')
            ]);

            setAnalytics({
                summary: overviewResponse.data.summary || {},
                dailyTrend: overviewResponse.data.daily_trend || [],
                widgets: widgetResponse.data.widgets || [],
                locations: locationResponse.data.locations || []
            });

        } catch (err) {
            console.error('Analytics loading error:', err);

            setAnalyticsError(
                err.response?.data?.message ||
                'Unable to load analytics.'
            );
        } finally {
            setAnalyticsLoading(false);
        }
    }, [analyticsDays]);

    useEffect(() => {
        if (activeTab === 'analytics') {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            loadAnalytics();
        }
    }, [activeTab, loadAnalytics]);

    // Dashboard statistics
    const stats = useMemo(() => ({
        totalWidgets: widgets.length,
        totalSubmissions: submissions.length,

        activeWidgets: widgets.filter(
            widget => widget.status === 'active'
        ).length,

        recentSubmissions: submissions.filter(submission => {
            if (!submission.created_at) return false;

            const date = new Date(submission.created_at);
            const sevenDaysAgo = new Date();

            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

            return date >= sevenDaysAgo;
        }).length
    }), [widgets, submissions]);

    // Widget modal
    const openCreateModal = () => {
        setEditingWidget(null);
        setFormData(emptyForm);
        setShowModal(true);
    };

    const openEditModal = (widget) => {
        setEditingWidget(widget);

        setFormData({
            title: widget.title || '',
            description: widget.description || '',
            widget_type: widget.widget_type || 'contact',
            button_text: widget.button_text || 'Submit',
            fields: JSON.stringify(widget.fields || [], null, 2)
        });

        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingWidget(null);
        setFormData(emptyForm);
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));
    };

    // Create or update widget
    const handleSaveWidget = async (e) => {
        e.preventDefault();

        let parsedFields;

        try {
            parsedFields = JSON.parse(formData.fields);

            if (!Array.isArray(parsedFields)) {
                throw new Error('Fields must be a JSON array.');
            }
        } catch {
            alert('Please enter valid JSON array data in Fields.');
            return;
        }

        const payload = {
            title: formData.title.trim(),
            description: formData.description.trim(),
            widget_type: formData.widget_type.trim(),
            button_text: formData.button_text.trim(),
            fields: parsedFields
        };

        if (
            !payload.title ||
            !payload.widget_type ||
            !payload.button_text
        ) {
            alert('Please complete all required fields.');
            return;
        }

        setSaving(true);

        try {
            if (editingWidget) {
                await api.put(`/widgets/${editingWidget.id}`, payload);
            } else {
                await api.post('/widgets', payload);
            }

            closeModal();
            await loadDashboard();

        } catch (err) {
            alert(
                err.response?.data?.message ||
                'Unable to save widget.'
            );
        } finally {
            setSaving(false);
        }
    };

    // Delete widget
    const handleDeleteWidget = async (widget) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${widget.title}"?`
        );

        if (!confirmed) return;

        try {
            await api.delete(`/widgets/${widget.id}`);
            await loadDashboard();
        } catch (err) {
            alert(
                err.response?.data?.message ||
                'Unable to delete widget.'
            );
        }
    };

    // Formatting helpers
    const formatDate = (date) => {
        if (!date) return '—';

        return new Date(date).toLocaleString('en-IN', {
            dateStyle: 'medium',
            timeStyle: 'short'
        });
    };

    const getVisitorName = (submission) => {
        const data = submission.visitor_data || {};

        return (
            data.name ||
            data.fullName ||
            data.full_name ||
            data.email ||
            'Anonymous visitor'
        );
    };

    const getWidgetTitle = (widgetId) => {
        const widget = widgets.find(
            item => String(item.id) === String(widgetId)
        );

        return widget?.title || 'Unknown widget';
    };

    // Overview page
    const renderOverview = () => (
        <>
            <div className="welcome-section">
                <div>
                    <h1>Dashboard Overview</h1>
                    <p>
                        Welcome back! Here's what's happening with WidgetFlow.
                    </p>
                </div>

                <button
                    className="primary-btn"
                    onClick={openCreateModal}
                >
                    + Create Widget
                </button>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon purple">▦</div>
                    <p>Total Widgets</p>
                    <h2>{stats.totalWidgets}</h2>
                    <span>Your created widgets</span>
                </div>

                <div className="stat-card">
                    <div className="stat-icon blue">▤</div>
                    <p>Total Submissions</p>
                    <h2>{stats.totalSubmissions}</h2>
                    <span>All visitor submissions</span>
                </div>

                <div className="stat-card">
                    <div className="stat-icon green">✓</div>
                    <p>Active Widgets</p>
                    <h2>{stats.activeWidgets}</h2>
                    <span>Widgets marked active</span>
                </div>

                <div className="stat-card">
                    <div className="stat-icon orange">◷</div>
                    <p>Recent Submissions</p>
                    <h2>{stats.recentSubmissions}</h2>
                    <span>Last 7 days</span>
                </div>
            </div>

            <section className="content-card">
                <div className="section-heading">
                    <div>
                        <h2>Recent Widgets</h2>
                        <p>Manage your recently created widgets.</p>
                    </div>

                    <button
                        className="text-btn"
                        onClick={() => setActiveTab('widgets')}
                    >
                        View all
                    </button>
                </div>

                {widgets.length === 0 ? (
                    <div className="empty-state">
                        <h3>No widgets yet</h3>
                        <p>Create your first widget to get started.</p>

                        <button
                            className="primary-btn"
                            onClick={openCreateModal}
                        >
                            Create your first widget
                        </button>
                    </div>
                ) : (
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Widget Name</th>
                                    <th>Type</th>
                                    <th>Status</th>
                                    <th>Created</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {widgets.slice(0, 5).map(widget => (
                                    <tr key={widget.id}>
                                        <td>
                                            <strong>{widget.title}</strong>
                                        </td>

                                        <td>{widget.widget_type}</td>

                                        <td>
                                            <span className={`status-badge ${
                                                widget.status === 'active'
                                                    ? 'active'
                                                    : 'inactive'
                                            }`}>
                                                {widget.status || 'Unknown'}
                                            </span>
                                        </td>

                                        <td>{formatDate(widget.created_at)}</td>

                                        <td>
                                            <button
                                                className="small-btn"
                                                onClick={() => openEditModal(widget)}
                                            >
                                                Edit
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            <section className="content-card">
                <div className="section-heading">
                    <div>
                        <h2>Recent Submissions</h2>
                        <p>Latest visitor activity.</p>
                    </div>

                    <button
                        className="text-btn"
                        onClick={() => setActiveTab('submissions')}
                    >
                        View all
                    </button>
                </div>

                {submissions.length === 0 ? (
                    <div className="empty-state">
                        <p>No submissions received yet.</p>
                    </div>
                ) : (
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Visitor</th>
                                    <th>Widget</th>
                                    <th>Location</th>
                                    <th>Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {submissions.slice(0, 5).map(item => (
                                    <tr key={item.id}>
                                        <td>{getVisitorName(item)}</td>
                                        <td>{getWidgetTitle(item.widget_id)}</td>

                                        <td>
                                            {[item.city, item.country]
                                                .filter(Boolean)
                                                .join(', ') || 'Unknown'}
                                        </td>

                                        <td>{formatDate(item.created_at)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </>
    );

    // Widgets page
    const renderWidgets = () => (
        <section className="content-card">
            <div className="section-heading">
                <div>
                    <h1>My Widgets</h1>
                    <p>Create and manage all your widgets.</p>
                </div>

                <button
                    className="primary-btn"
                    onClick={openCreateModal}
                >
                    + Create Widget
                </button>
            </div>

            {widgets.length === 0 ? (
                <div className="empty-state">
                    <h3>No widgets available</h3>
                    <p>Start by creating your first widget.</p>
                </div>
            ) : (
                <div className="widget-grid">
                    {widgets.map(widget => (
                        <article className="widget-card" key={widget.id}>
                            <div className="widget-card-top">
                                <div className="widget-symbol">▦</div>

                                <span className={`status-badge ${
                                    widget.status === 'active'
                                        ? 'active'
                                        : 'inactive'
                                }`}>
                                    {widget.status || 'Unknown'}
                                </span>
                            </div>

                            <h3>{widget.title}</h3>

                            <p>
                                {widget.description ||
                                    'No description provided.'}
                            </p>

                            <div className="widget-meta">
                                <span>Type: {widget.widget_type}</span>

                                <span>
                                    {Array.isArray(widget.fields)
                                        ? widget.fields.length
                                        : 0} fields
                                </span>
                            </div>

                            <div className="widget-actions">
                                <button
                                    className="small-btn"
                                    onClick={() => openEditModal(widget)}
                                >
                                    Edit
                                </button>

                                <button
                                    className="danger-btn"
                                    onClick={() => handleDeleteWidget(widget)}
                                >
                                    Delete
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );

    // Submissions page
    const renderSubmissions = () => (
        <section className="content-card">
            <div className="section-heading">
                <div>
                    <h1>Submissions</h1>
                    <p>View all data submitted by your visitors.</p>
                </div>

                <span className="total-label">
                    {submissions.length} total
                </span>
            </div>

            {submissions.length === 0 ? (
                <div className="empty-state">
                    <h3>No submissions found</h3>
                    <p>Your visitor submissions will appear here.</p>
                </div>
            ) : (
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Visitor</th>
                                <th>Widget</th>
                                <th>Location</th>
                                <th>Submitted Data</th>
                                <th>Date</th>
                            </tr>
                        </thead>

                        <tbody>
                            {submissions.map(item => (
                                <tr key={item.id}>
                                    <td>{getVisitorName(item)}</td>
                                    <td>{getWidgetTitle(item.widget_id)}</td>

                                    <td>
                                        {[item.city, item.country]
                                            .filter(Boolean)
                                            .join(', ') || 'Unknown'}
                                    </td>

                                    <td>
                                        <details className="submission-details">
                                            <summary>View data</summary>

                                            <pre>
                                                {JSON.stringify(
                                                    item.visitor_data,
                                                    null,
                                                    2
                                                )}
                                            </pre>
                                        </details>
                                    </td>

                                    <td>{formatDate(item.created_at)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );

    // Analytics page
    const renderAnalytics = () => {
        const summary = analytics.summary;

        const maxSubmissions = Math.max(
            ...analytics.dailyTrend.map(
                item => Number(item.submissions) || 0
            ),
            1
        );

        return (
            <section className="analytics-section">

                <div className="section-heading analytics-heading">
                    <div>
                        <h1>Analytics</h1>
                        <p>
                            Understand your widget performance and visitor activity.
                        </p>
                    </div>

                    <select
                        value={analyticsDays}
                        onChange={e =>
                            setAnalyticsDays(Number(e.target.value))
                        }
                    >
                        <option value={7}>Last 7 days</option>
                        <option value={30}>Last 30 days</option>
                        <option value={90}>Last 90 days</option>
                    </select>
                </div>

                {analyticsError && (
                    <div className="error-message">
                        {analyticsError}

                        <button onClick={loadAnalytics}>
                            Retry
                        </button>
                    </div>
                )}

                {analyticsLoading ? (
                    <div className="loading-state">
                        <div className="spinner"></div>
                        <p>Loading analytics...</p>
                    </div>
                ) : (
                    <>
                        <div className="stats-grid">
                            <div className="stat-card">
                                <div className="stat-icon purple">▤</div>
                                <p>Total Submissions</p>
                                <h2>
                                    {summary.total_submissions ?? 0}
                                </h2>
                                <span>All-time submissions</span>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon blue">◷</div>
                                <p>Today's Submissions</p>
                                <h2>
                                    {summary.today_submissions ?? 0}
                                </h2>
                                <span>Received today</span>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon green">✓</div>
                                <p>Active Widgets</p>
                                <h2>
                                    {summary.active_widgets ?? 0}
                                </h2>
                                <span>Currently active</span>
                            </div>
                        </div>

                        <section className="content-card">
                            <h2>Daily Submission Trend</h2>
                            <p>
                                Visitor submissions over the selected period.
                            </p>

                            {analytics.dailyTrend.length === 0 ? (
                                <div className="empty-state">
                                    <p>No trend data available.</p>
                                </div>
                            ) : (
                                <div className="trend-list">
                                    {analytics.dailyTrend.map(item => {
                                        const count =
                                            Number(item.submissions) || 0;

                                        const width =
                                            (count / maxSubmissions) * 100;

                                        return (
                                            <div
                                                className="trend-item"
                                                key={item.date}
                                            >
                                                <span>
                                                    {new Date(item.date)
                                                        .toLocaleDateString(
                                                            'en-IN',
                                                            {
                                                                day: '2-digit',
                                                                month: 'short',
                                                                timeZone: 'Asia/Kolkata'
                                                            }
                                                        )}
                                                </span>

                                                <div className="trend-bar-track">
                                                    <div
                                                        className="trend-bar"
                                                        style={{
                                                            width: `${width}%`
                                                        }}
                                                    />
                                                </div>

                                                <strong>{count}</strong>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>

                        <section className="content-card">
                            <h2>Widget Performance</h2>
                            <p>
                                Submission count for each widget.
                            </p>

                            {analytics.widgets.length === 0 ? (
                                <div className="empty-state">
                                    <p>No widgets available.</p>
                                </div>
                            ) : (
                                <div className="table-wrapper">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Widget</th>
                                                <th>Type</th>
                                                <th>Status</th>
                                                <th>Submissions</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {analytics.widgets.map(widget => (
                                                <tr key={widget.widget_id}>
                                                    <td>{widget.title}</td>
                                                    <td>{widget.widget_type}</td>
                                                    <td>
                                                        <span className={`status-badge ${
                                                            widget.status === 'active'
                                                                ? 'active'
                                                                : 'inactive'
                                                        }`}>
                                                            {widget.status}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        {widget.total_submissions}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>

                        <section className="content-card">
                            <h2>Visitor Locations</h2>
                            <p>
                                Geographical breakdown of submissions.
                            </p>

                            {analytics.locations.length === 0 ? (
                                <div className="empty-state">
                                    <p>No location data available.</p>
                                </div>
                            ) : (
                                <div className="table-wrapper">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Country</th>
                                                <th>City</th>
                                                <th>Submissions</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {analytics.locations.map(
                                                (location, index) => (
                                                    <tr
                                                        key={`${location.country}-${location.city}-${index}`}
                                                    >
                                                        <td>{location.country}</td>
                                                        <td>{location.city}</td>
                                                        <td>
                                                            {location.total_submissions}
                                                        </td>
                                                    </tr>
                                                )
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    </>
                )}
            </section>
        );
    };

    return (
        <div className="dashboard-layout">

            {/* Sidebar */}
            <aside className="sidebar">
                <div className="brand">
                    <div className="brand-logo">W</div>
                    <span>WidgetFlow</span>
                </div>

                <div className="sidebar-label">MENU</div>

                <nav className="sidebar-nav">
                    <button
                        className={
                            activeTab === 'overview'
                                ? 'nav-item active'
                                : 'nav-item'
                        }
                        onClick={() => setActiveTab('overview')}
                    >
                        <span>▦</span> Overview
                    </button>

                    <button
                        className={
                            activeTab === 'widgets'
                                ? 'nav-item active'
                                : 'nav-item'
                        }
                        onClick={() => setActiveTab('widgets')}
                    >
                        <span>▣</span> My Widgets
                    </button>

                    <button
                        className={
                            activeTab === 'submissions'
                                ? 'nav-item active'
                                : 'nav-item'
                        }
                        onClick={() => setActiveTab('submissions')}
                    >
                        <span>▤</span> Submissions
                    </button>

                    <button
                        className={
                            activeTab === 'analytics'
                                ? 'nav-item active'
                                : 'nav-item'
                        }
                        onClick={() => setActiveTab('analytics')}
                    >
                        <span>▥</span> Analytics
                    </button>
                </nav>

                <div className="sidebar-bottom">
                    <div className="user-profile">
                        <div className="avatar">
                            {(user?.name || 'U').charAt(0).toUpperCase()}
                        </div>

                        <div className="user-info">
                            <strong>{user?.name || 'User'}</strong>
                            <span>{user?.email || ''}</span>
                        </div>
                    </div>

                    <button className="logout-btn" onClick={onLogout}>
                        ↪ Logout
                    </button>
                </div>
            </aside>

            {/* Main content */}
            <main className="dashboard-main">
                <header className="topbar">
                    <div>
                        <h2>WidgetFlow</h2>
                        <span>Workspace / {activeTab}</span>
                    </div>

                    <button
                        className="refresh-btn"
                        onClick={
                            activeTab === 'analytics'
                                ? loadAnalytics
                                : loadDashboard
                        }
                        disabled={
                            loading ||
                            analyticsLoading
                        }
                    >
                        ↻ Refresh
                    </button>
                </header>

                <div className="dashboard-content">
                    {error && (
                        <div className="error-message">
                            {error}
                            <button onClick={loadDashboard}>
                                Retry
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <div className="loading-state">
                            <div className="spinner"></div>
                            <p>Loading your dashboard...</p>
                        </div>
                    ) : (
                        <>
                            {activeTab === 'overview' && renderOverview()}
                            {activeTab === 'widgets' && renderWidgets()}
                            {activeTab === 'submissions' && renderSubmissions()}
                            {activeTab === 'analytics' && renderAnalytics()}
                        </>
                    )}
                </div>
            </main>

            {/* Create/Edit widget modal */}
            {showModal && (
                <div
                    className="modal-overlay"
                    onClick={closeModal}
                >
                    <div
                        className="widget-modal"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="modal-header">
                            <div>
                                <h2>
                                    {editingWidget
                                        ? 'Edit Widget'
                                        : 'Create Widget'}
                                </h2>

                                <p>Configure your widget details.</p>
                            </div>

                            <button
                                className="modal-close"
                                onClick={closeModal}
                                type="button"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSaveWidget}>
                            <label>Widget Title *</label>

                            <input
                                name="title"
                                value={formData.title}
                                onChange={handleFormChange}
                                placeholder="Enter widget title"
                                required
                            />

                            <label>Description</label>

                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleFormChange}
                                placeholder="Describe your widget"
                                rows="3"
                            />

                            <label>Widget Type *</label>

                            <input
                                name="widget_type"
                                value={formData.widget_type}
                                onChange={handleFormChange}
                                placeholder="e.g. contact, feedback"
                                required
                            />

                            <label>Button Text</label>

                            <input
                                name="button_text"
                                value={formData.button_text}
                                onChange={handleFormChange}
                                required
                            />

                            <label>Fields (JSON Array)</label>

                            <textarea
                                name="fields"
                                value={formData.fields}
                                onChange={handleFormChange}
                                rows="5"
                                className="json-input"
                            />

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="cancel-btn"
                                    onClick={closeModal}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="primary-btn"
                                    disabled={saving}
                                >
                                    {saving
                                        ? 'Saving...'
                                        : editingWidget
                                            ? 'Update Widget'
                                            : 'Create Widget'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Dashboard;
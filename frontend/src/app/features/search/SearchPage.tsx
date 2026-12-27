import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    SearchTabs,
    SearchByText,
    SearchByImage,
    SearchResults,
    NearbyPlaceholder,
    SearchRecommendBlock,
} from './components';
import { useSearch, useAuthLevel } from './hooks';
import { Header } from '@/app/features/home/components';

export function SearchPage() {
    const navigate = useNavigate();
    const [urlSearchParams] = useSearchParams();
    const { t } = useTranslation();
    const { isGuest, isTenant, isVip, loading: authLoading, authVerified } = useAuthLevel();
    const isLoggedIn = !authLoading && !isGuest;
    const [useMyLocation, setUseMyLocation] = useState(false);
    const basicOnly = !authLoading && isGuest;

    const {
        results,
        isSearching,
        hasSearched,
        searchByText,
        searchByImage,
        searchNearby,
        resetSearch,
        imageSearchError,
        searchError,
    } = useSearch(isLoggedIn);

    // Image tab: logged-in tenants/landlord/staff see the tab; non-VIP see locked upgrade UI inside the panel.
    const showImageTab = authVerified ? (isTenant || isVip) : false;

    return (
        <div className="min-h-dvh bg-background">
            <Header onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />

            {/* Hero section */}
            <section className="pt-8 sm:pt-10 pb-6 sm:pb-8">
                <div className="max-w-4xl mx-auto px-4 sm:px-6.5 text-center mb-6">
                    <h1 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight mb-1.5">
                        {isLoggedIn ? t('search.pageTitle') : t('search.pageTitleGuest')}
                    </h1>
                    <p className="text-sm text-muted-foreground max-w-lg mx-auto mb-0">
                        {isLoggedIn ? t('search.aiSubtitle') : t('search.guestSubtitle')}
                    </p>
                </div>

                <div className="max-w-4xl mx-auto px-4 sm:px-6.5">
                    <SearchTabs showImageTab={showImageTab}>
                        {(activeTab, setActiveTab) => (
                            <>
                                {activeTab === 'text' ? (
                                    <SearchByText
                                        key={`search-text-${urlSearchParams.toString()}`}
                                        onSearch={searchByText}
                                        isSearching={isSearching}
                                        basicOnly={basicOnly}
                                        onUseMyLocationChange={setUseMyLocation}
                                    />
                                ) : (
                                    <SearchByImage
                                        onSearch={searchByImage}
                                        isSearching={isSearching}
                                        imageSearchError={imageSearchError}
                                        isVip={isVip}
                                        onSwitchToText={() => setActiveTab('text')}
                                    />
                                )}
                            </>
                        )}
                    </SearchTabs>

                    {basicOnly && (
                        <p className="mt-3 text-center text-xs text-muted-foreground mb-0">
                            {t('search.guestLoginPrompt')}{' '}
                            <button
                                type="button"
                                onClick={() => navigate('/login')}
                                className="font-medium text-foreground underline underline-offset-4 hover:text-primary transition-colors cursor-pointer"
                            >
                                {t('search.loginNow')}
                            </button>
                        </p>
                    )}
                </div>
            </section>

            {/* Main content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6.5 pb-10.5">
                {useMyLocation && (
                    <NearbyPlaceholder
                        onSearchNearby={searchNearby}
                        isSearching={isSearching}
                        isLoggedIn={isLoggedIn}
                    />
                )}

                {!hasSearched && !isSearching && (
                    <SearchRecommendBlock />
                )}

                <SearchResults
                    results={results}
                    isSearching={isSearching}
                    hasSearched={hasSearched}
                    searchError={searchError}
                    onReset={resetSearch}
                />
            </main>
        </div>
    );
}

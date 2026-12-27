import { HeartFilled, HeartOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { message } from 'antd';
import { useFavorites } from '@/app/context/useFavorites';
import { useAuth } from '@/app/context/useAuth';
import type { FavoriteRoom } from '@/app/context/favorites-context';

type Props = {
    favoritePayload: FavoriteRoom;
    className?: string;
};

export function RoomFavoriteButton({ favoritePayload, className }: Props) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user, accessToken } = useAuth();
    const { isFavorite, addFavorite, removeFavorite } = useFavorites();
    const roomId = favoritePayload.id;
    const favorited = isFavorite(roomId);
    const HeartIcon = favorited ? HeartFilled : HeartOutlined;

    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();

        if (!user || !accessToken) {
            message.warning(t('shared.favorite.loginToSave'));
            navigate('/login');
            return;
        }

        if (favorited) {
            removeFavorite(roomId);
        } else {
            addFavorite(favoritePayload);
        }
    };

    return (
        <button
            type="button"
            onClick={handleClick}
            className={`w-8 h-8 rounded-full bg-white/90 dark:bg-card/90 hover:bg-white dark:hover:bg-card border border-border/40 shadow-xs inline-flex items-center justify-center transition-transform active:scale-90 touch-manipulation cursor-pointer ${className ?? ''}`}
            title={!user ? t('shared.favorite.loginToSaveTitle') : (favorited ? t('listing.unfavorite') : t('listing.favorite'))}
            aria-label={!user ? t('shared.favorite.loginToSaveTitle') : (favorited ? t('listing.unfavorite') : t('listing.favorite'))}
        >
            <HeartIcon
                style={{ color: favorited ? '#ef4444' : undefined }}
                className={`text-base transition-colors ${favorited ? '!text-red-500 text-red-500' : 'text-muted-foreground hover:text-red-500'}`}
            />
        </button>
    );
}

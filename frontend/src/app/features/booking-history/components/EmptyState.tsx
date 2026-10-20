interface EmptyStateProps {
    onExplore: () => void;
}

export function EmptyState({ onExplore }: EmptyStateProps) {
    return (
        <div className="bg-card border border-border rounded-lg px-6.5 py-10.5 text-center">
            <h3 className="text-lg font-semibold mb-1">Chưa có booking nào</h3>
            <p className="text-sm text-muted-foreground mb-4">
                Bắt đầu tìm kiếm phòng trọ phù hợp với bạn ngay hôm nay!
            </p>
            <button
                onClick={onExplore}
                className="h-8 px-3 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary-hover transition-colors"
            >
                Khám phá phòng trọ
            </button>
        </div>
    );
}

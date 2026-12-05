export function createConfirmModal() {
    const modal = document.getElementById('confirm-modal');
    const titleEl = document.getElementById('confirm-modal-title');
    const messageEl = document.getElementById('confirm-modal-message');
    const cancelBtn = document.getElementById('confirm-modal-cancel');
    const okBtn = document.getElementById('confirm-modal-ok');

    let isOpen = false;

    function show({ title, message, confirmLabel, confirmVariant = 'primary' }) {
        return new Promise((resolve) => {
            isOpen = true;
            titleEl.textContent = title;
            messageEl.textContent = message;
            okBtn.textContent = confirmLabel;
            okBtn.className = `btn ${confirmVariant === 'danger' ? 'btn-danger' : 'btn-primary'}`;
            modal.hidden = false;

            const cleanup = (result) => {
                modal.hidden = true;
                isOpen = false;
                okBtn.removeEventListener('click', onConfirm);
                cancelBtn.removeEventListener('click', onCancel);
                modal.removeEventListener('click', onBackdropClick);
                document.removeEventListener('keydown', onKeyDown, true);
                resolve(result);
            };

            const onConfirm = () => cleanup(true);
            const onCancel = () => cleanup(false);
            const onBackdropClick = (event) => {
                if (event.target === modal) cleanup(false);
            };
            const onKeyDown = (event) => {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    event.stopPropagation();
                    cleanup(false);
                }
            };

            okBtn.addEventListener('click', onConfirm);
            cancelBtn.addEventListener('click', onCancel);
            modal.addEventListener('click', onBackdropClick);
            document.addEventListener('keydown', onKeyDown, true);

            okBtn.focus();
        });
    }

    return {
        show,
        get isOpen() {
            return isOpen;
        }
    };
}

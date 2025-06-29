import React from 'react';

import emptyState from '@/apps/web/public//emptystate.png';

import styles from './EmptyState.module.css';

export const EMPTY_STATE_DATA_TEST_ID = "EmptyState";

function EmptyState() {
    return (
        <div data-testid={EMPTY_STATE_DATA_TEST_ID} className={styles.emptyState}>
            <div className={styles.emptyStateContent}>
                <div className={styles.emptyStateIcon}>
                    <img src={emptyState.src}
                        alt="" />
                </div>
                <div className={styles.emptyStateMessage}>No records has been added yet.</div>
                <div className={styles.emptyStateHelp}>
                    {'Add a new record by simply clicking on "Add item" button.'}
                </div>
            </div>
        </div>
    );
}

export default EmptyState;
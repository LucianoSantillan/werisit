// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { Typography } from '@mui/material';
import React from 'react';

import noResultsFound from '@/apps/web/public//not_found_image_logo_my_things.png';

import styles from './NoResultFound.module.css';

function NoResultFound() {
    return (
        <>
            <div className={styles.emptyState}>

                <img style={{ width: "250px" }} src={noResultsFound.src}
                    alt="" />
                <Typography>No he encontrado resultados para esta busqueda</Typography>
            </div>
        </>
    );
}

export default NoResultFound;
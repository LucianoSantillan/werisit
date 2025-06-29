import axios from 'axios';

import { Space } from '@/domainOLD/box';

export interface DeleteSpaceApiHandlerParams {
    id: number;
}

export const deleteSpaceApiHandler = async ({id}: {id: number}) : Promise<Space> =>  {
    const res = await axios.post('/api/deleteSpace', { id });
    return res.data;
};
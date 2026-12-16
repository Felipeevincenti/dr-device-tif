import 'dotenv/config';
import { loadEnvironment } from '../config/environment';
import { createDataSource } from './data-source';

export default createDataSource(loadEnvironment(process.env).database);

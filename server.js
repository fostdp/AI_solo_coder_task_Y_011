import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'dist')));

const DATA_FILE = path.join(__dirname, 'experiment-records.json');

function readRecords() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error reading records:', err);
  }
  return [];
}

function writeRecords(records) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2));
  } catch (err) {
    console.error('Error writing records:', err);
  }
}

function validateExperimentData(data) {
  const errors = [];

  const lightIntensity = parseFloat(data.lightIntensity);
  if (isNaN(lightIntensity) || lightIntensity < 0 || lightIntensity > 100) {
    errors.push('光强必须在0-100%范围内');
  }

  const wavelength = parseFloat(data.wavelength);
  if (isNaN(wavelength) || wavelength < 400 || wavelength > 700) {
    errors.push('波长必须在400-700nm范围内');
  }

  const oxygenRate = parseFloat(data.oxygenRate);
  if (isNaN(oxygenRate) || oxygenRate < 0 || oxygenRate > 100) {
    errors.push('氧气释放速率必须在0-100范围内');
  }

  const atpRate = parseFloat(data.atpRate);
  if (isNaN(atpRate) || atpRate < 0 || atpRate > 100) {
    errors.push('ATP合成速率必须在0-100范围内');
  }

  const electronRate = parseFloat(data.electronRate);
  if (isNaN(electronRate) || electronRate < 0 || electronRate > 100) {
    errors.push('电子传递速率必须在0-100范围内');
  }

  const photonCount = parseInt(data.photonCount);
  if (isNaN(photonCount) || photonCount < 0 || photonCount > 1000000) {
    errors.push('光子吸收数必须在0-1000000范围内');
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitizedData: {
      lightIntensity: lightIntensity,
      wavelength: wavelength,
      oxygenRate: Math.round(oxygenRate * 10) / 10,
      atpRate: Math.round(atpRate * 10) / 10,
      electronRate: Math.round(electronRate * 10) / 10,
      photonCount: photonCount
    }
  };
}

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: '光合作用模拟实验记录 API',
      version: '1.0.0',
      description: '用于管理光合作用模拟实验记录的REST API接口文档',
      contact: {
        name: '开发团队'
      }
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: '开发服务器'
      }
    ],
    components: {
      schemas: {
        ExperimentRecord: {
          type: 'object',
          required: ['lightIntensity', 'wavelength', 'oxygenRate', 'atpRate', 'electronRate', 'photonCount'],
          properties: {
            id: {
              type: 'integer',
              description: '记录唯一标识符'
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              description: '创建时间'
            },
            lightIntensity: {
              type: 'number',
              minimum: 0,
              maximum: 100,
              description: '光强度 (0-100%)'
            },
            wavelength: {
              type: 'number',
              minimum: 400,
              maximum: 700,
              description: '光波长 (nm)'
            },
            oxygenRate: {
              type: 'number',
              minimum: 0,
              maximum: 100,
              description: '氧气释放速率'
            },
            atpRate: {
              type: 'number',
              minimum: 0,
              maximum: 100,
              description: 'ATP合成速率'
            },
            electronRate: {
              type: 'number',
              minimum: 0,
              maximum: 100,
              description: '电子传递速率'
            },
            photonCount: {
              type: 'integer',
              minimum: 0,
              maximum: 1000000,
              description: '光子吸收数'
            }
          }
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              default: false
            },
            errors: {
              type: 'array',
              items: {
                type: 'string'
              }
            },
            message: {
              type: 'string'
            }
          }
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              default: true
            },
            data: {
              $ref: '#/components/schemas/ExperimentRecord'
            }
          }
        }
      }
    }
  },
  apis: ['./server.js']
};

const specs = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
  explorer: true,
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: '光合作用模拟 API 文档'
}));

/**
 * @swagger
 * /api/records:
 *   get:
 *     summary: 获取所有实验记录
 *     tags: [实验记录]
 *     responses:
 *       200:
 *         description: 成功返回实验记录列表
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ExperimentRecord'
 */
app.get('/api/records', (req, res) => {
  const records = readRecords();
  res.json(records);
});

/**
 * @swagger
 * /api/records:
 *   post:
 *     summary: 创建新的实验记录
 *     tags: [实验记录]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ExperimentRecord'
 *     responses:
 *       200:
 *         description: 记录创建成功
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: 数据验证失败
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
app.post('/api/records', (req, res) => {
  const validation = validateExperimentData(req.body);

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      errors: validation.errors,
      message: '数据验证失败'
    });
  }

  const records = readRecords();
  const newRecord = {
    id: Date.now(),
    timestamp: new Date().toISOString(),
    ...validation.sanitizedData
  };
  records.push(newRecord);
  writeRecords(records);
  res.json({
    success: true,
    data: newRecord
  });
});

/**
 * @swagger
 * /api/records/{id}:
 *   delete:
 *     summary: 删除指定的实验记录
 *     tags: [实验记录]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: 记录ID
 *     responses:
 *       200:
 *         description: 删除成功
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   default: true
 */
app.delete('/api/records/:id', (req, res) => {
  let records = readRecords();
  records = records.filter(r => r.id !== parseInt(req.params.id));
  writeRecords(records);
  res.json({ success: true });
});

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: 健康检查
 *     tags: [系统]
 *     responses:
 *       200:
 *         description: 服务正常运行
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 timestamp:
 *                   type: string
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'photosynthesis-simulation-api'
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
  console.log(`🌱 Photosynthesis Simulation API v1.0.0\n`);
});

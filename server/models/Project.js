const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Employee = require('./Employee');

const Project = sequelize.define('Project', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    projectTitle: {
        type: DataTypes.STRING,
        allowNull: false
    },
    priority: {
        type: DataTypes.ENUM('High', 'Medium', 'Low'),
        defaultValue: 'Medium'
    },
    startDate: {
        type: DataTypes.DATE
    },
    endDate: {
        type: DataTypes.DATE
    },
    category: {
        type: DataTypes.STRING
    },
    budget: {
        type: DataTypes.DECIMAL(15, 2)
    },
    projectSource: {
        type: DataTypes.STRING
    },
    description: {
        type: DataTypes.TEXT
    },
    notes: {
        type: DataTypes.TEXT
    },
    clientName: {
        type: DataTypes.STRING
    },
    clientEmail: {
        type: DataTypes.STRING
    },
    clientPhone: {
        type: DataTypes.STRING
    },
    clientCompany: {
        type: DataTypes.STRING
    },
    clientCountry: {
        type: DataTypes.STRING
    },
    status: {
        type: DataTypes.STRING,
        defaultValue: 'Active'
    },
    tags: {
        type: DataTypes.TEXT, // Store as JSON string
        get() {
            const rawValue = this.getDataValue('tags');
            return rawValue ? JSON.parse(rawValue) : [];
        },
        set(value) {
            this.setDataValue('tags', JSON.stringify(value));
        }
    },
    mongodb_id: {
        type: DataTypes.STRING(24),
        allowNull: true
    }
}, {
    tableName: 'projects',
    timestamps: true
});

const ProjectTeam = sequelize.define('ProjectTeam', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    project_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'projects',
            key: 'id'
        }
    },
    employeeId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'employees',
            key: 'id'
        }
    },
    task: {
        type: DataTypes.STRING
    },
    assignedDate: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'project_team',
    timestamps: false
});

const ProjectDocumentation = sequelize.define('ProjectDocumentation', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    project_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'projects',
            key: 'id'
        }
    },
    filename: {
        type: DataTypes.STRING
    },
    url: {
        type: DataTypes.STRING
    }
}, {
    tableName: 'project_documentation',
    timestamps: false
});

Project.hasMany(ProjectTeam, { foreignKey: 'project_id', as: 'team' });
ProjectTeam.belongsTo(Project, { foreignKey: 'project_id' });
ProjectTeam.belongsTo(Employee, { foreignKey: 'employeeId', as: 'employee' });

Project.hasMany(ProjectDocumentation, { foreignKey: 'project_id', as: 'documentation' });
ProjectDocumentation.belongsTo(Project, { foreignKey: 'project_id' });

module.exports = { Project, ProjectTeam, ProjectDocumentation };

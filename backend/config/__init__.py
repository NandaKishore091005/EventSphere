"""Configure PyMySQL as MySQLdb drop-in for Django 5.2+."""
import pymysql

pymysql.version_info = (2, 2, 7, "final", 0)
pymysql.install_as_MySQLdb()

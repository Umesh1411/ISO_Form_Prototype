export function demoIdentityMiddleware(req, res, next) {
  req.user = {
    id: 'demo-faculty-01',
    name: 'Prof. Vijay Marathe',
    role: 'Faculty Demo Access',
    registrationNo: '12410886',
    email: 'vijay.marathe@vit.edu',
    isDemo: true,
    authType: 'DEMO_IDENTITY_PROVIDER'
  };

  res.setHeader('X-EduCampus-Auth-Mode', 'DEMO_STANDALONE');
  next();
}

export function enforceDepartmentAccess() {
  return (req, res, next) => {
    const dept = req.params.departmentId || req.query.departmentId || req.body.department_id;
    const allowed = ['mechanical', 'civil', 'electrical'];
    if (dept && !allowed.includes(dept)) {
      return res.status(404).json({
        success: false,
        error: `Department '${dept}' was not found.`
      });
    }
    next();
  };
}
